import type { TagTone } from "../ui/Tag";

export type Candidate = { [key: string]: any };

export type Verdict = "advance" | "review" | "decline";

export const VERDICTS: Record<Verdict, { label: string; tone: TagTone; text: string; bg: string; border: string }> = {
  advance: {
    label: "Advance",
    tone: "ok",
    text: "text-ok",
    bg: "bg-ok/[0.08]",
    border: "border-ok/35",
  },
  review: {
    label: "Needs review",
    tone: "warn",
    text: "text-warn",
    bg: "bg-warn/[0.08]",
    border: "border-warn/35",
  },
  decline: {
    label: "Decline",
    tone: "bad",
    text: "text-bad",
    bg: "bg-bad/[0.08]",
    border: "border-bad/35",
  },
};

// Older sessions stored "Yes"/"No"; newer ones store advance/review/decline.
export function getVerdict(c: Candidate): Verdict {
  const r = String(c.recommendation || c.feedback?.recommendation || "").toLowerCase();
  if (r === "advance" || r === "yes") return "advance";
  if (r === "decline" || r === "no") return "decline";
  if (r === "review") return "review";
  return c.isRecommended ? "advance" : "review";
}

export type SessionBadge = { label: string; tone: TagTone } | null;

/** What to show instead of a score while a session has no result yet. null = scored. */
export function getSessionBadge(c: Candidate): SessionBadge {
  const scoringStatus: string = c.scoringStatus || "completed";
  if (scoringStatus === "completed") return null;
  if (c.status === "in_progress") return { label: "In progress", tone: "info" };
  if (scoringStatus === "failed") return { label: "Scoring failed", tone: "bad" };
  if (scoringStatus === "skipped") return { label: "No responses", tone: "neutral" };
  return { label: "Scoring…", tone: "neutral" };
}

export const isScored = (c: Candidate) => (c.scoringStatus || "completed") === "completed";

export const formatScore = (c: Candidate) => Number(Number(c.averageRating || 0).toFixed(2));
