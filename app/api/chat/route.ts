import { createClient, HindsightClient, sdk } from "@vectorize-io/hindsight-client";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export const runtime = "nodejs";

async function getAuthenticatedContext() {
  const jar = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) throw new Error("Authentication is not configured.");

  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (items: { name: string; value: string; options: CookieOptions }[]) =>
        items.forEach(({ name, value, options }) => jar.set(name, value, options)),
    },
  }) as unknown as SupabaseClient<Database, "public", "public", Database["public"]>;
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error("Unauthorized");
  return { supabase, user };
}

function getHindsight() {
  const apiKey = process.env.HINDSIGHT_API_KEY;
  const bankId = process.env.HINDSIGHT_BANK_ID;
  if (!apiKey || !bankId) throw new Error("Hindsight Cloud is not configured.");
  const client = new HindsightClient({
    baseUrl: process.env.HINDSIGHT_BASE_URL || "https://api.hindsight.ai",
    apiKey,
  });
  return { client, bankId };
}

function errorResponse(error: unknown) {
  const message = error instanceof Error ? error.message : "Request failed.";
  const status = message === "Unauthorized" ? 401 : message.includes("not configured") ? 503 : 502;
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: Request) {
  try {
    const { user } = await getAuthenticatedContext();
    const { bankId } = getHindsight();
    const params = new URL(request.url).searchParams;
    const query = params.get("q")?.trim();
    const apiKey = process.env.HINDSIGHT_API_KEY!;
    const listClient = createClient({
      baseUrl: process.env.HINDSIGHT_BASE_URL || "https://api.hindsight.ai",
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    // The installed high-level wrapper predates list-memory tag query options.
    // Hindsight's generated SDK exposes the documented List Memories endpoint;
    // the API docs define these tags/tags_match query parameters.
    const { data, error } = await sdk.listMemories({
      client: listClient,
      path: { bank_id: bankId },
      query: {
        limit: 100,
        offset: 0,
        ...(query ? { q: query } : {}),
        tags: [`owner:${user.id}`],
        tags_match: "all_strict",
      } as { limit: number; offset: number; q?: string; tags: string[]; tags_match: string },
    });
    if (error) throw new Error("Hindsight memories could not be loaded.");
    return NextResponse.json(data);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  let supabase: Awaited<ReturnType<typeof getAuthenticatedContext>>["supabase"] | undefined;
  let conversationId: string | undefined;
  let incomingMessageId: string | undefined;

  try {
    const context = await getAuthenticatedContext();
    supabase = context.supabase;
    const { client, bankId } = getHindsight();
    const payload = await request.json() as { message?: string; conversationId?: string };
    const message = payload.message?.trim();
    conversationId = payload.conversationId;
    if (!message || message.length > 2000) {
      return NextResponse.json({ error: "Enter a message under 2,000 characters." }, { status: 400 });
    }
    if (!conversationId) {
      return NextResponse.json({ error: "Choose or create a conversation first." }, { status: 400 });
    }

    // RLS applies to this session. Confirm the thread exists for this signed-in owner.
    const { data: conversation, error: conversationError } = await supabase
      .from("rd_conversations")
      .select("id, customer_id")
      .eq("id", conversationId)
      .maybeSingle();
    if (conversationError) throw new Error("Could not verify this conversation. Apply the RecallDesk database migration first.");
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    const { data: customer, error: customerError } = await supabase
      .from("rd_customers")
      .select("id, full_name")
      .eq("id", conversation.customer_id)
      .maybeSingle();
    if (customerError || !customer) return NextResponse.json({ error: "Customer profile not found." }, { status: 404 });

    const { data: customerMessage, error: insertMessageError } = await supabase
      .from("rd_messages")
      .insert({ conversation_id: conversationId, sender_role: "customer", body: message, delivery_status: "pending" })
      .select("id")
      .single();
    if (insertMessageError || !customerMessage) {
      throw new Error("Could not save your message. Confirm the RecallDesk database migration has been applied.");
    }
    incomingMessageId = customerMessage.id;

    // Retrieve from Hindsight before generating. Stored chat transcripts are operational
    // history only; the Hindsight bank remains the long-term memory source of truth.
    const ownerTag = `owner:${context.user.id}`;
    const customerTag = `customer:${customer.id}`;
    const memoryTags = [ownerTag, customerTag];
    const recalled = await client.recall(bankId, message, { tags: memoryTags, tagsMatch: "all_strict" });
    const memories = recalled.results.slice(0, 5).map((item) => ({ text: item.text, type: item.type }));
    const memoryContext = memories.length
      ? `Relevant Hindsight memories retrieved for this customer:\n${memories.map((item) => `- ${item.text}`).join("\n")}`
      : "No relevant Hindsight memories were retrieved. Do not imply prior knowledge.";
    const reflected = await client.reflect(
      bankId,
      `Customer: ${customer.full_name}\nCustomer support message: ${message}\nWrite a warm, concise response. Use retrieved customer context only when relevant. Never claim an action was taken without evidence.`,
      { context: memoryContext, tags: memoryTags, tagsMatch: "all_strict" },
    );

    await client.retain(
      bankId,
      `Customer message: ${message}\nSupport reply: ${reflected.text}\nConversation: ${conversationId}`,
      { context: `RecallDesk support conversation for ${customer.full_name}`,
        metadata: { owner_id: context.user.id, customer_id: customer.id, conversation_id: conversationId },
        tags: memoryTags },
    );

    const { data: assistantMessage, error: assistantInsertError } = await supabase
      .from("rd_messages")
      .insert({ conversation_id: conversationId, sender_role: "agent", body: reflected.text, delivery_status: "sent" })
      .select("id, sender_role, body, delivery_status, created_at")
      .single();
    if (assistantInsertError || !assistantMessage) {
      throw new Error("Hindsight responded, but the reply could not be saved to conversation history.");
    }

    await supabase
      .from("rd_messages")
      .update({ delivery_status: "sent" })
      .eq("id", incomingMessageId);
    await supabase
      .from("rd_conversations")
      .update({ status: "open" })
      .eq("id", conversationId);

    return NextResponse.json({ reply: reflected.text, memories, stored: true, message: assistantMessage });
  } catch (error) {
    if (supabase && incomingMessageId) {
      await supabase.from("rd_messages").update({ delivery_status: "failed" }).eq("id", incomingMessageId);
    }
    return errorResponse(error);
  }
}
