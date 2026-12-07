import { GoogleGenAI, Schema } from "@google/genai";

// SERVER ONLY.
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/** Fast model for question / skill generation. */
// "-latest" aliases track Google's current model, so retired names (gemini-2.5-*
// returned 404 "no longer available to new users") can't break generation again.
// Tested against the project key on 2026-12-06: gemini-3.1-flash-lite answers in ~1.5s;
// gemini-flash-latest / gemini-3.8-flash hung past 40s; gemini-2.5-* are 404 for new keys.
export const FAST_MODEL = process.env.GEMINI_FAST_MODEL || "gemini-3.1-flash-lite";
/** Stronger model used to judge interviews. */
// Pro models have no quota on this key (429). Set GEMINI_JUDGE_MODEL=gemini-pro-latest
// once billing is enabled.
export const JUDGE_MODEL = process.env.GEMINI_JUDGE_MODEL || "gemini-3.1-flash-lite";

type GenerateJSONOptions = {
  prompt: string;
  schema: Schema;
  systemInstruction?: string;
  model?: string;
  temperature?: number;
  /** 0 disables thinking. gemini-2.5-pro cannot go below 128. */
  thinkingBudget?: number;
  maxAttempts?: number;
  /** Per-attempt time limit so a hung request fails instead of loading forever. */
  timeoutMs?: number;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Calls Gemini with structured output so the reply is guaranteed to be JSON
 * matching `schema` - no code-fence stripping, no Google Search tool.
 * Retries transient failures with a short backoff.
 */
export async function generateJSON<T>({
  prompt,
  schema,
  systemInstruction,
  model = FAST_MODEL,
  temperature = 0.4,
  thinkingBudget = 0,
  maxAttempts = 3,
  timeoutMs = 25_000,
}: GenerateJSONOptions): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature,
          thinkingConfig: { thinkingBudget },
          abortSignal: AbortSignal.timeout(timeoutMs),
        },
      });

      const text = response.text;
      if (!text) throw new Error("Empty response from model");
      return JSON.parse(text) as T;
    } catch (error) {
      lastError = error;
      if (attempt < maxAttempts) await sleep(800 * attempt * attempt);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Model request failed");
}
