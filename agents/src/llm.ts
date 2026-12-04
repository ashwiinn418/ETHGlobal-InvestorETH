import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { LanguageModel } from "ai";
import { env } from "@agent-investor/shared";

const LLM_TIMEOUT_MS = 30_000;

export function llm(): LanguageModel {
  const provider = env("LLM_PROVIDER");
  if (provider !== "google") throw new Error(`Unsupported LLM_PROVIDER "${provider}" (supported: google)`);
  return createGoogleGenerativeAI({ apiKey: env("LLM_API_KEY") })(env("LLM_MODEL"));
}

export const llmTimeout = () => AbortSignal.timeout(LLM_TIMEOUT_MS);
