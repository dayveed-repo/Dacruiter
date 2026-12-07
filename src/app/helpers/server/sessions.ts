import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { buildInterviewAssistant } from "./interviewer";
import type { InterviewQuestion } from "../questions";

// SERVER ONLY.

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Eligibility =
  | { ok: true; interview: any; existing: any | null }
  | { ok: false; status: number; reason: string };

/**
 * Single source of truth for "may this person take this interview?".
 * Used by the join page pre-check and by start-session (authoritative).
 */
export async function checkEligibility(
  interviewId: string,
  email: string
): Promise<Eligibility> {
  const { data: interview, error } = await supabaseAdmin
    .from("interviews")
    .select("*")
    .eq("interviewId", interviewId)
    .maybeSingle();

  if (error || !interview) {
    return { ok: false, status: 404, reason: "Interview not found." };
  }
  if (interview.status !== "active") {
    return { ok: false, status: 400, reason: "Interview is no longer active." };
  }
  if (interview.expiresAt && new Date(interview.expiresAt).getTime() < Date.now()) {
    return { ok: false, status: 400, reason: "This interview has expired." };
  }

  const { data: sessions, error: sessionsError } = await supabaseAdmin
    .from("interviewSessions")
    .select("id,userEmail,status,vapiCallId")
    .eq("interviewId", interviewId);

  if (sessionsError) {
    return { ok: false, status: 500, reason: "Unable to check interview sessions." };
  }

  const existing =
    (sessions || []).find(
      (s) => (s.userEmail || "").toLowerCase() === email.toLowerCase()
    ) || null;

  const cap = Number(interview.maxNumberOfApplicants || 0);
  const counted = (sessions || []).filter((s) => s.status !== "abandoned").length;
  if (cap > 0 && counted >= cap && !existing) {
    return { ok: false, status: 400, reason: "Interview participant limit exceeded." };
  }

  // One attempt per candidate. The only retry allowed is a session whose call
  // never actually connected (for example the mic failed to start).
  if (existing && !(existing.status === "in_progress" && !existing.vapiCallId)) {
    return {
      ok: false,
      status: 409,
      reason: "An interview session already exists for this email address.",
    };
  }

  return { ok: true, interview, existing };
}

/** Creates the session row (status in_progress) and the server-built call config. */
export async function startSession(args: {
  interviewId: string;
  username: string;
  email: string;
}) {
  const email = args.email.trim().toLowerCase();
  const username = args.username.trim().slice(0, 100);

  if (!username || !EMAIL_RE.test(email)) {
    return { ok: false as const, status: 400, reason: "A valid name and email are required." };
  }

  const eligibility = await checkEligibility(args.interviewId, email);
  if (!eligibility.ok) return eligibility;

  const { interview, existing } = eligibility;
  const questions = (interview.questions || []) as InterviewQuestion[];
  if (!questions.length) {
    return { ok: false as const, status: 422, reason: "This interview has no questions." };
  }

  let session: { id: number; sessionToken: string } | null = null;

  if (existing) {
    // Call never connected: reuse the row, restart the clock.
    const { data, error } = await supabaseAdmin
      .from("interviewSessions")
      .update({ username, startTime: new Date().toISOString() })
      .eq("id", existing.id)
      .eq("status", "in_progress")
      .is("vapiCallId", null)
      .select("id,sessionToken")
      .maybeSingle();
    if (error || !data) {
      return { ok: false as const, status: 409, reason: "Unable to resume this session." };
    }
    session = data;
  } else {
    const { data, error } = await supabaseAdmin
      .from("interviewSessions")
      .insert({
        interviewId: args.interviewId,
        username,
        userEmail: email,
        status: "in_progress",
        scoringStatus: "waiting",
        startTime: new Date().toISOString(),
      })
      .select("id,sessionToken")
      .single();

    if (error || !data) {
      // 23505 = unique violation: someone (or a double click) got there first.
      const duplicate = error?.code === "23505";
      return {
        ok: false as const,
        status: duplicate ? 409 : 500,
        reason: duplicate
          ? "An interview session already exists for this email address."
          : "Unable to start the interview.",
      };
    }
    session = data;
  }

  const config = buildInterviewAssistant({
    interview: { ...interview, questions },
    candidateName: username,
    sessionId: session.id,
    sessionToken: session.sessionToken,
  });

  return {
    ok: true as const,
    sessionToken: session.sessionToken,
    ...config,
  };
}

// ---------------------------------------------------------------- Vapi calls

export type NormalizedCall = {
  callId: string;
  ended: boolean;
  endedReason: string | null;
  recordingUrl: string | null;
  startedAt: string | null;
  endedAt: string | null;
  metadata: Record<string, any>;
  messages: { role: "assistant" | "user"; content: string }[];
};

/**
 * Vapi echoes the metadata we set in the assistant config under
 * `assistant.metadata` (verified against a real call), not at `call.metadata`.
 * Accept any of the places it can appear.
 */
export function callMetadata(input: any): Record<string, any> {
  const call = input?.call || input || {};
  return (
    call.metadata ||
    call.assistant?.metadata ||
    call.assistantOverrides?.metadata ||
    input?.assistant?.metadata ||
    {}
  );
}

/** Accepts either a GET /call/:id body or a webhook end-of-call-report message. */
export function normalizeVapiCall(input: any): NormalizedCall {
  const call = input?.call || input || {};
  const artifact = input?.artifact || call?.artifact || {};
  const raw: any[] = artifact.messages || call.messages || [];

  const messages = raw
    .filter((m) => m && ["user", "assistant", "bot"].includes(String(m.role)))
    .map((m) => ({
      role: (m.role === "user" ? "user" : "assistant") as "assistant" | "user",
      content: String(m.message ?? m.content ?? "").trim(),
    }))
    .filter((m) => m.content);

  return {
    callId: String(call.id || input?.id || ""),
    ended: (input?.type === "end-of-call-report") || call.status === "ended",
    endedReason: input?.endedReason || call.endedReason || null,
    recordingUrl:
      artifact.recordingUrl ||
      artifact.recording?.mono?.combinedUrl ||
      call.recordingUrl ||
      null,
    startedAt: input?.startedAt || call.startedAt || null,
    endedAt: input?.endedAt || call.endedAt || null,
    metadata: callMetadata(input),
    messages,
  };
}

/** Server-to-server lookup of a call. Needs VAPI_PRIVATE_KEY. */
export async function fetchVapiCall(callId: string): Promise<NormalizedCall | null> {
  const key = process.env.VAPI_PRIVATE_KEY;
  if (!key || !callId) return null;
  try {
    const res = await fetch(`https://api.vapi.ai/call/${encodeURIComponent(callId)}`, {
      headers: { Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return normalizeVapiCall(await res.json());
  } catch (error) {
    console.error("fetchVapiCall failed", error);
    return null;
  }
}

/**
 * Stores the authoritative transcript + call details and queues scoring.
 * Idempotent: safe to call from the webhook, finalize route and cron.
 * Returns true when this call moved the session to "ended".
 */
export async function ingestCall(
  session: { id: number; interviewId: string; scoringStatus?: string },
  call: NormalizedCall
): Promise<boolean> {
  const hasCandidateSpeech = call.messages.some((m) => m.role === "user");

  const { count } = await supabaseAdmin
    .from("transcripts")
    .select("id", { count: "exact", head: true })
    .eq("interviewSessionId", session.id);

  if (!count && call.messages.length) {
    const { error } = await supabaseAdmin.from("transcripts").insert(
      call.messages.map((m) => ({
        message: m.content,
        messageSource: m.role,
        interviewId: session.interviewId,
        interviewSessionId: session.id,
      }))
    );
    if (error) {
      console.error("ingestCall: transcript insert failed", error.message);
      return false;
    }
  }

  const alreadyDone = ["completed", "processing", "pending"].includes(
    session.scoringStatus || ""
  );

  const update: Record<string, any> = {
    status: "ended",
    vapiCallId: call.callId || undefined,
    recordingUrl: call.recordingUrl,
    endedReason: call.endedReason,
    endTime: call.endedAt || new Date().toISOString(),
  };

  if (!alreadyDone) {
    update.scoringStatus = hasCandidateSpeech ? "pending" : "skipped";
    update.scoringError = hasCandidateSpeech ? null : "No candidate responses were recorded.";
  }

  const { error } = await supabaseAdmin
    .from("interviewSessions")
    .update(update)
    .eq("id", session.id);

  if (error) {
    console.error("ingestCall: session update failed", error.message);
    return false;
  }
  return true;
}
