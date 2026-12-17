import nextEnv from "@next/env";
import { createClient, HindsightClient, sdk } from "@vectorize-io/hindsight-client";

const { loadEnvConfig } = nextEnv;

loadEnvConfig(process.cwd());

const apiKey = process.env.HINDSIGHT_API_KEY;
const configuredDemoBankId = process.env.HINDSIGHT_DEMO_BANK_ID;
const privateBankId = process.env.HINDSIGHT_BANK_ID;
const suggestedDemoBankId = "recalldesk-judges-demo";
const baseUrl = process.env.HINDSIGHT_BASE_URL || "https://api.hindsight.ai";

if (!apiKey) {
  console.error("Hindsight server API key is missing. No bank was accessed.");
  process.exit(1);
}

const api = createClient({ baseUrl, headers: { Authorization: `Bearer ${apiKey}` } });
const banks = await sdk.listBanks({ client: api });
if (banks.error || !banks.data?.banks) {
  console.error("Hindsight List Banks could not verify available banks.");
  process.exit(1);
}
const demoBankId = configuredDemoBankId || suggestedDemoBankId;
if (privateBankId && privateBankId === demoBankId) {
  console.error("Refusing to seed: the demo bank must be different from the private workspace bank.");
  process.exit(1);
}

const client = new HindsightClient({ baseUrl, apiKey });
const listedDemoBank = banks.data.banks.some((bank) => bank.bank_id === demoBankId);
if (!listedDemoBank && configuredDemoBankId) {
  console.error("The configured dedicated demo bank was not returned by Hindsight List Banks. No bank was changed.");
  process.exit(1);
}
if (!listedDemoBank) {
  // The owner authorized creation if List Banks showed no dedicated demo bank.
  await client.createBank(demoBankId, {
    name: "RecallDesk Judges Demo",
    reflectMission: "You support fictional RecallDesk demo customers. Use only retrieved facts, distinguish unknown delivery status from confirmed facts, and never claim an action occurred without evidence.",
  });
  const verifiedBanks = await sdk.listBanks({ client: api });
  if (verifiedBanks.error || !verifiedBanks.data?.banks?.some((bank) => bank.bank_id === demoBankId)) {
    console.error("The dedicated bank create request completed, but List Banks did not verify it. No memories were seeded.");
    process.exit(1);
  }
}
const tag = "demo:maya-rao";
const memory = "Fictional customer Maya Rao contacted RecallDesk about a Nimbus espresso machine leaking from the base. Support confirmed the leak and arranged a replacement unit; the replacement shipment is requested but no carrier status is known. Maya prefers support delivery updates on Saturdays and is available Saturday morning to receive the replacement. Do not claim the replacement has shipped or invent a tracking number.";
const query = "Maya Rao Nimbus espresso replacement issue and Saturday morning delivery update preference";
let existing = await client.recall(demoBankId, query, { tags: [tag], tagsMatch: "all_strict", maxTokens: 900 });
if (!existing.results.length) {
  await client.retain(demoBankId, memory, {
    documentId: "recalldesk-demo-maya-rao-conversation-one",
    context: "Synthetic first conversation for the public RecallDesk judge demo. Customer identity and support case are fictional.",
    metadata: { customer: "Maya Rao", conversation: "maya-conversation-one", scope: "public-demo" },
    tags: [tag, "demo:conversation-one", "customer:maya-rao"],
  });
}

// This is intentionally a distinct, second-conversation query.
let verification;
for (let attempt = 0; attempt < 4; attempt += 1) {
  verification = await client.recall(
    demoBankId,
    "In a separate follow-up conversation, Maya asks when her replacement espresso machine will arrive. What was the original issue and when is she available?",
    { tags: [tag], tagsMatch: "all_strict", maxTokens: 1200 },
  );
  if (verification.results.length) break;
  await new Promise((resolve) => setTimeout(resolve, 1200));
}
if (!verification?.results.length) {
  console.error("Hindsight retained the scenario but did not return it for the separate follow-up query.");
  process.exit(1);
}

const [generic, enhanced] = await Promise.all([
  client.reflect(demoBankId, "Maya asks when her replacement will arrive. Respond without using customer history.", {
    context: "No previous conversation is available. Ask what issue and delivery preference apply.",
    tags: ["demo:generic-baseline-empty"], tagsMatch: "all_strict",
  }),
  client.reflect(demoBankId, "Maya asks when her replacement will arrive. Respond using the retrieved customer history.", {
    context: verification.results.map((item) => item.text).join("\n"),
    tags: [tag], tagsMatch: "all_strict",
  }),
]);
if (!generic.text || !enhanced.text) {
  console.error("Hindsight did not return both comparison responses.");
  process.exit(1);
}
console.log("Dedicated demo bank verified through List Banks; Maya scenario retained or already present.");
if (!configuredDemoBankId) console.log(`Set HINDSIGHT_DEMO_BANK_ID in the server environment before enabling /api/demo: ${demoBankId}`);
console.log(`Cross-conversation Hindsight recall verified: ${verification.results.length} memory result(s).`);
console.log("Both generic and memory-informed responses were generated by Hindsight Reflect.");
