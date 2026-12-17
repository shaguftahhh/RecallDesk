import { NextResponse } from "next/server";
import { getDemoHindsight, MAYA_DEMO_TAG } from "@/lib/demo-hindsight";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FOLLOW_UP = "Customer message in a separate follow-up conversation: Maya Rao asks, ‘Can you tell me where my replacement is? I have a limited window on Saturday morning to receive it.’ Write a concise, empathetic support response. Be transparent about what is known; never claim a shipment status or action without evidence.";

function responseError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET() {
  try {
    const { client, bankId } = getDemoHindsight();
    const recalled = await client.recall(
      bankId,
      "Maya Rao's previous Nimbus espresso machine issue, replacement request, and support delivery preferences",
      { tags: [MAYA_DEMO_TAG], tagsMatch: "all_strict", maxTokens: 1200 },
    );
    const memories = recalled.results.slice(0, 8).map((item) => ({ text: item.text, type: item.type }));
    return NextResponse.json(
      { memories, source: "hindsight", retrieved: memories.length > 0 },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return responseError("Live demo memories are unavailable. Check the server-side demo bank configuration.", 503);
  }
}

export async function POST(request: Request) {
  try {
    const raw = await request.text();
    if (raw.length > 1024) return responseError("Invalid demo action.", 413);
    let body: { action?: string };
    try { body = JSON.parse(raw) as { action?: string }; }
    catch { return responseError("Invalid demo action.", 400); }
    if (body.action !== "maya-follow-up") return responseError("Unknown demo action.", 400);

    const { client, bankId } = getDemoHindsight();
    const recalled = await client.recall(
      bankId,
      "In this new support conversation, Maya Rao is asking about her replacement for the Nimbus espresso machine. What issue and delivery preference has she shared before?",
      { tags: [MAYA_DEMO_TAG], tagsMatch: "all_strict", maxTokens: 1400 },
    );
    const memories = recalled.results.slice(0, 5).map((item) => ({ text: item.text, type: item.type }));
    if (!memories.length) {
      return responseError("Maya's Hindsight memory has not been seeded yet. The demo will not invent a recall.", 409);
    }

    const baseline = await client.reflect(
      bankId,
      FOLLOW_UP,
      {
        context: "Generic baseline: no previous conversation or customer memory is available. Do not assume why a replacement was requested or when the customer is available. Ask for the missing context.",
        tags: ["demo:generic-baseline-empty"],
        tagsMatch: "all_strict",
      },
    );
    const memoryEnhanced = await client.reflect(
      bankId,
      FOLLOW_UP,
      {
        context: `Actual memories retrieved from Hindsight before this separate conversation:\n${memories.map((memory) => `- ${memory.text}`).join("\n")}`,
        tags: [MAYA_DEMO_TAG],
        tagsMatch: "all_strict",
      },
    );

    return NextResponse.json(
      { memories, genericResponse: baseline.text, memoryEnhancedResponse: memoryEnhanced.text, source: "hindsight" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return responseError("Hindsight could not complete the demo comparison. No synthetic recall was substituted.", 503);
  }
}
