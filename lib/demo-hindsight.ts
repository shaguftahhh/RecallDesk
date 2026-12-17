import { HindsightClient } from "@vectorize-io/hindsight-client";

/** Public demo scope. Never falls back to the authenticated user's bank. */
export function getDemoHindsight() {
  const apiKey = process.env.HINDSIGHT_API_KEY;
  const bankId = process.env.HINDSIGHT_DEMO_BANK_ID;
  if (!apiKey || !bankId) throw new Error("The isolated demo memory service is not configured.");
  if (process.env.HINDSIGHT_BANK_ID && bankId === process.env.HINDSIGHT_BANK_ID) {
    throw new Error("The demo memory bank must be separate from the private workspace bank.");
  }
  return {
    bankId,
    client: new HindsightClient({
      baseUrl: process.env.HINDSIGHT_BASE_URL || "https://api.hindsight.ai",
      apiKey,
    }),
  };
}

export const MAYA_DEMO_TAG = "demo:maya-rao";
