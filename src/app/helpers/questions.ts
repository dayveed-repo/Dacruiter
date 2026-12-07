import { interviewTypes } from "./constants";

export type InterviewQuestion = {
  question: string;
  type: string;
  /** What a strong answer covers. Used by the judge, hidden from candidates. */
  rubric?: string;
  /** Up to two optional follow-up angles for the interviewer. */
  probes?: string[];
  source?: "ai" | "custom";
};

export const MAX_QUESTIONS = 30;
export const MAX_QUESTION_LENGTH = 500;
export const MAX_RUBRIC_LENGTH = 1000;
export const MAX_PROBE_LENGTH = 300;

/** Roughly one question per four minutes, within sensible bounds. */
export const targetQuestionCount = (durationMinutes: number) =>
  Math.max(3, Math.min(20, Math.round(durationMinutes / 4)));

/**
 * Validates and normalises questions coming from the browser or the model.
 * Shared by the editor (client) and create-interview (server).
 */
export function sanitizeQuestions(
  input: unknown
): { questions: InterviewQuestion[]; error?: string } {
  if (!Array.isArray(input) || input.length === 0) {
    return { questions: [], error: "Interview must contain at least one question" };
  }
  if (input.length > MAX_QUESTIONS) {
    return { questions: [], error: `An interview can have at most ${MAX_QUESTIONS} questions` };
  }

  const questions: InterviewQuestion[] = [];

  for (let i = 0; i < input.length; i++) {
    const raw = input[i] as Record<string, unknown> | null;
    const n = i + 1;
    const text = typeof raw?.question === "string" ? raw.question.trim() : "";
    if (text.length < 5) {
      return { questions: [], error: `Question ${n} is too short` };
    }
    if (text.length > MAX_QUESTION_LENGTH) {
      return { questions: [], error: `Question ${n} is longer than ${MAX_QUESTION_LENGTH} characters` };
    }

    const type = interviewTypes.find(
      (t) => t.toLowerCase() === String(raw?.type ?? "").trim().toLowerCase()
    );
    if (!type) {
      return { questions: [], error: `Question ${n} needs a valid type` };
    }

    const rubric =
      typeof raw?.rubric === "string" ? raw.rubric.trim().slice(0, MAX_RUBRIC_LENGTH) : "";

    const probes = (Array.isArray(raw?.probes) ? raw.probes : [])
      .filter((p): p is string => typeof p === "string")
      .map((p) => p.trim().slice(0, MAX_PROBE_LENGTH))
      .filter(Boolean)
      .slice(0, 2);

    questions.push({
      question: text,
      type,
      ...(rubric ? { rubric } : {}),
      ...(probes.length ? { probes } : {}),
      source: raw?.source === "custom" ? "custom" : "ai",
    });
  }

  return { questions };
}
