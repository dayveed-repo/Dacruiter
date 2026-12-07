"use client";
import Logo from "@/app/components/Logo";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";
import { LuTimer, LuMic, LuPhoneOff, LuCircleAlert } from "react-icons/lu";
import Vapi from "@vapi-ai/web";
import Modal from "@/app/components/Modal";
import Spinner from "@/app/components/Spinner";
import { Skeleton } from "@/app/components/ui/Skeleton";

type Phase = "loading" | "ready" | "starting" | "live" | "ending";

// Everything the Vapi event handlers need lives in a ref, so handlers
// registered once can never read stale React state.
type SessionRef = {
  token: string;
  callId: string | null;
  finalized: boolean;
  durationSeconds: number;
  startedAtMs: number | null;
  sentWrapUp: boolean;
  sentTimeUp: boolean;
};

const emptySession = (): SessionRef => ({
  token: "",
  callId: null,
  finalized: false,
  durationSeconds: 0,
  startedAtMs: null,
  sentWrapUp: false,
  sentTimeUp: false,
});

const WRAP_UP_AT_SECONDS = 120;

const formatClock = (total: number) => {
  const s = Math.max(0, Math.floor(total));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
};

const InterviewSession = () => {
  const { interviewId } = useParams<{ interviewId: string }>();
  const router = useRouter();

  const vapiRef = useRef<Vapi | null>(null);
  const sessionRef = useRef<SessionRef>(emptySession());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const finalizeRef = useRef<() => void>(() => {});
  const storageKey = `dacruiter_session_${interviewId}`;

  const [interview, setInterview] = useState<null | { [key: string]: any }>(null);
  const [joinedUser, setJoinedUser] = useState({ username: "", email: "" });
  const [phase, setPhase] = useState<Phase>("loading");
  const [errorText, setErrorText] = useState("");
  const [consent, setConsent] = useState(false);
  const [assistantSpeaking, setAssistantSpeaking] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(false);
  const [lines, setLines] = useState<{ role: string; content: string }[]>([]);

  const stopTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const nudge = (content: string) => {
    try {
      vapiRef.current?.send({ type: "add-message", message: { role: "system", content } });
    } catch (error) {
      console.error("Failed to send time notice", error);
    }
  };

  const startTimer = () => {
    stopTimer();
    timerRef.current = setInterval(() => {
      const s = sessionRef.current;
      if (!s.startedAtMs) return;
      const left = s.durationSeconds - (Date.now() - s.startedAtMs) / 1000;
      setRemaining(left);

      if (left <= WRAP_UP_AT_SECONDS && !s.sentWrapUp) {
        s.sentWrapUp = true;
        nudge(
          "Two minutes remain. Finish the current exchange, skip any remaining questions, and close the interview."
        );
      }
      if (left <= 0 && !s.sentTimeUp) {
        s.sentTimeUp = true;
        nudge("Time is up. Close the interview now.");
      }
    }, 1000);
  };

  // Hands off to the server and leaves immediately. The server fetches the
  // transcript from Vapi itself; the webhook and a retry cron are backstops.
  const finalize = () => {
    const s = sessionRef.current;
    if (!s.token || s.finalized) return;
    s.finalized = true;
    stopTimer();

    try {
      fetch("/api/session/finalize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionToken: s.token, callId: s.callId }),
        keepalive: true,
      }).catch(() => {});
    } catch {}

    try {
      sessionStorage.removeItem(storageKey);
    } catch {}
    router.replace(`/interview/${interviewId}/completed`);
  };
  finalizeRef.current = finalize;

  // Initial load: recover an interrupted call, otherwise fetch public details.
  useEffect(() => {
    const load = async () => {
      try {
        const saved = JSON.parse(sessionStorage.getItem(storageKey) || "null");
        if (saved?.token && saved?.callId) {
          // The page was reloaded mid-call. The call is gone; save what exists.
          sessionRef.current = { ...emptySession(), token: saved.token, callId: saved.callId };
          finalizeRef.current();
          return;
        }
      } catch {}

      const userData = JSON.parse(
        sessionStorage.getItem("decruiter_interview_applicant") || "{}"
      );
      if (!userData?.email) {
        router.push(`/interview/${encodeURIComponent(interviewId)}`);
        return;
      }
      setJoinedUser({ username: userData.username || "", email: userData.email || "" });

      try {
        const res = await fetch(`/api/get-interview?interviewId=${encodeURIComponent(interviewId)}`);
        const data = await res.json();
        if (data?.interview?.status === "active") {
          setInterview(data.interview);
          setRemaining(Number(data.interview.duration || 0) * 60);
          setPhase("ready");
        } else {
          setErrorText(data?.interview ? "This interview is no longer active." : "Failed to fetch interview data");
        }
      } catch (error) {
        console.error("Error fetching interview details:", error);
        setErrorText("Failed to fetch interview data");
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Vapi client + event handlers (registered once; only touch refs/setters).
  useEffect(() => {
    const vapi = new Vapi(process.env.NEXT_PUBLIC_VAPI_KEY!);
    vapiRef.current = vapi;

    const onCallStart = () => {
      sessionRef.current.startedAtMs = Date.now();
      setPhase("live");
      startTimer();
    };
    const onCallEnd = () => finalizeRef.current();
    const onSpeechStart = () => setAssistantSpeaking(true);
    const onSpeechEnd = () => setAssistantSpeaking(false);
    const onMessage = (msg: any) => {
      if (msg?.type === "conversation-update" && Array.isArray(msg.conversation)) {
        setLines(
          msg.conversation
            .filter((c: any) => c.role === "user" || c.role === "assistant")
            .map((c: any) => ({ role: c.role, content: String(c.content || "") }))
        );
      }
    };
    const onError = (error: any) => {
      console.error("Vapi error", error);
      if (!sessionRef.current.startedAtMs) {
        setErrorText("Could not connect to the interview. Please check your connection and try again.");
        setPhase("ready");
      }
    };

    vapi.on("call-start", onCallStart);
    vapi.on("call-end", onCallEnd);
    vapi.on("speech-start", onSpeechStart);
    vapi.on("speech-end", onSpeechEnd);
    vapi.on("message", onMessage);
    vapi.on("error", onError);

    // Closing the tab mid-call: stop the call and tell the server best-effort.
    const onPageHide = () => {
      const s = sessionRef.current;
      if (s.token && s.callId && !s.finalized) {
        navigator.sendBeacon?.(
          "/api/session/finalize",
          new Blob([JSON.stringify({ sessionToken: s.token, callId: s.callId })], {
            type: "text/plain",
          })
        );
      }
      try {
        vapi.stop();
      } catch {}
    };
    window.addEventListener("pagehide", onPageHide);

    return () => {
      window.removeEventListener("pagehide", onPageHide);
      vapi.off("call-start", onCallStart);
      vapi.off("call-end", onCallEnd);
      vapi.off("speech-start", onSpeechStart);
      vapi.off("speech-end", onSpeechEnd);
      vapi.off("message", onMessage);
      vapi.off("error", onError);
      stopTimer();
      try {
        vapi.stop();
      } catch {}
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startInterview = async () => {
    if (phase !== "ready" || !consent || !interview) return;
    setErrorText("");
    setPhase("starting");

    // Check the microphone BEFORE a session is created so a denied
    // permission never uses up the candidate's single attempt.
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
    } catch {
      setErrorText("Microphone access is required. Allow it in your browser and try again.");
      setPhase("ready");
      return;
    }

    try {
      const res = await fetch("/api/start-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewId,
          username: joinedUser.username,
          email: joinedUser.email,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data?.success) {
        setErrorText(data?.error || "Unable to start the interview.");
        setPhase("ready");
        return;
      }

      sessionRef.current = {
        ...emptySession(),
        token: data.sessionToken,
        durationSeconds: data.durationSeconds,
      };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({ token: data.sessionToken }));
      } catch {}

      const call: any = await vapiRef.current?.start(data.assistant, data.assistantOverrides);
      sessionRef.current.callId = call?.id || null;
      try {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ token: data.sessionToken, callId: sessionRef.current.callId })
        );
      } catch {}
    } catch (error) {
      console.error("Failed to start interview", error);
      setErrorText("Could not start the interview. Please try again.");
      setPhase("ready");
    }
  };

  const endInterview = () => {
    if (phase === "ending") return;
    setPhase("ending");
    setShowModal(false);
    try {
      vapiRef.current?.stop();
    } catch {}
    // call-end normally triggers finalize; this is a safety net.
    setTimeout(() => finalizeRef.current(), 5000);
  };

  const live = phase === "live" || phase === "ending";
  const initials = joinedUser.username
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");

  const statusLine =
    errorText ||
    (phase === "loading"
      ? "Loading interview"
      : phase === "ready"
      ? "Tick the box above and start when ready."
      : phase === "starting"
      ? "Connecting…"
      : phase === "ending"
      ? "Wrapping up…"
      : "Interview in progress");

  const visibleLines = lines.slice(-3);

  return (
    <main className="flex min-h-screen flex-col bg-canvas font-sans">
      <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-hair bg-app px-4 md:px-6">
        <Logo size="sm" />

        <div
          title="Time remaining"
          className={`num flex h-8 items-center gap-2 rounded-lg border bg-panel px-3 text-sm font-medium ${
            live ? "border-bad/35" : "border-edge"
          }`}
        >
          {live ? (
            <span className="h-2 w-2 rounded-full bg-bad shadow-[0_0_0_4px_rgba(242,113,107,0.18)]" />
          ) : (
            <LuTimer className="text-base text-mute" />
          )}
          <span>{remaining === null ? "--:--" : formatClock(remaining)}</span>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6 md:px-6 md:py-9">
        <div>
          <p className="cap">Interview</p>
          {phase === "loading" && !errorText ? (
            <Skeleton className="mt-2 h-7 w-64" />
          ) : (
            <h1 className="mt-1.5 text-xl font-semibold md:text-[22px]">
              {interview?.title || "Interview"}
            </h1>
          )}
        </div>

        {phase === "loading" && !errorText ? (
          <div role="status" aria-label="Loading interview" className="grid gap-3.5 sm:grid-cols-2">
            <Skeleton className="h-[220px] rounded-[14px] md:h-[260px]" />
            <Skeleton className="hidden h-[260px] rounded-[14px] sm:block" />
            <span className="sr-only">Loading interview</span>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2">
            {/* AI interviewer */}
            <div
              className={`relative grid h-[220px] place-items-center rounded-[14px] border bg-panel transition-shadow md:h-[260px] ${
                assistantSpeaking && live
                  ? "border-signal/50 shadow-[0_0_0_4px_rgba(198,244,50,0.06)]"
                  : "border-edge"
              }`}
            >
              <div className="relative grid h-[96px] w-[96px] place-items-center">
                {assistantSpeaking && live && (
                  <>
                    <span className="speaking-ring absolute -inset-[14px] rounded-full border-2 border-signal/35" />
                    <span
                      className="speaking-ring absolute -inset-[28px] rounded-full border-2 border-signal/20"
                      style={{ animationDelay: "0.4s" }}
                    />
                  </>
                )}
                <div className="h-full w-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#e4ff8a,#c6f432_45%,#7c9a16)]" />
              </div>
              <span className="absolute bottom-3 left-3.5 flex items-center gap-1.5 text-xs font-medium text-soft">
                {assistantSpeaking && live && (
                  <span className="h-1.5 w-1.5 rounded-full bg-signal" />
                )}
                AI interviewer{assistantSpeaking && live ? " · speaking" : ""}
              </span>
            </div>

            {/* Candidate */}
            <div className="relative hidden h-[260px] place-items-center rounded-[14px] border border-edge bg-panel sm:grid">
              <div className="grid h-[84px] w-[84px] place-items-center rounded-full bg-[#2a2f3d] text-[26px] font-semibold uppercase">
                {initials || "?"}
              </div>
              <span className="absolute bottom-3 left-3.5 text-xs font-medium text-soft">You</span>
            </div>

            {/* Mobile: candidate as a small corner chip over the AI tile's row */}
            <div className="-mt-1 flex items-center gap-3 sm:hidden">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#2a2f3d] text-sm font-semibold uppercase">
                {initials || "?"}
              </div>
              <span className="text-xs font-medium text-soft">You</span>
            </div>
          </div>
        )}

        {!live && phase !== "loading" && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-edge bg-panel p-4 text-sm leading-relaxed text-[#d3d6dd]">
            <input
              type="checkbox"
              className="mt-1 h-[18px] w-[18px] shrink-0 cursor-pointer accent-[#c6f432]"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              I understand this interview is conducted by an AI, is{" "}
              <strong className="text-white">audio recorded and transcribed</strong>, and will be
              reviewed by the hiring team. I can only take it once.
            </span>
          </label>
        )}

        <div className="flex flex-col items-center gap-3">
          {!live ? (
            <button
              onClick={startInterview}
              className="btn btn-lg min-w-[220px]"
              disabled={phase !== "ready" || !consent}
            >
              {phase === "starting" ? (
                <>
                  <Spinner /> Starting…
                </>
              ) : (
                <>
                  <LuMic className="text-base" /> Start interview
                </>
              )}
            </button>
          ) : (
            <button
              onClick={() => phase === "live" && setShowModal(true)}
              disabled={phase === "ending"}
              className="grid h-14 w-14 cursor-pointer place-items-center rounded-full bg-bad text-white transition-[filter,opacity] hover:brightness-95 disabled:opacity-60 md:h-14 md:w-14"
              title="End interview"
              aria-label="End interview"
            >
              <LuPhoneOff className="text-2xl" />
            </button>
          )}

          <p
            role="status"
            className={`flex items-center justify-center gap-2 text-center text-sm font-medium ${
              errorText ? "text-bad" : "text-soft"
            }`}
          >
            {errorText && <LuCircleAlert className="shrink-0 text-base" />}
            {statusLine}
          </p>
        </div>

        {live && (
          <div className="mx-auto flex w-full max-w-xl flex-col items-stretch gap-2.5">
            <button
              type="button"
              className="cursor-pointer self-center text-[13px] font-medium text-signal hover:underline"
              onClick={() => setCaptionsOn((v) => !v)}
            >
              {captionsOn ? "Hide captions" : "Show captions"}
            </button>
            {captionsOn && (
              <div
                aria-live="polite"
                className="flex flex-col gap-2 rounded-xl border border-edge bg-panel px-4 py-3.5 text-sm leading-normal"
              >
                {visibleLines.length === 0 && <p className="text-mute">Captions will appear here.</p>}
                {visibleLines.map((l, i) => (
                  <p key={i} className={l.role === "user" ? "text-ink" : "text-mute"}>
                    <b className={`font-semibold ${l.role === "user" ? "" : "text-soft"}`}>
                      {l.role === "user" ? "You" : "Interviewer"}:
                    </b>{" "}
                    {l.content}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Modal open={showModal} title="End the interview?" onClose={() => setShowModal(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            endInterview();
          }}
        >
          <p className="mb-6 text-sm leading-relaxed text-mute">
            {interview?.title ? `${interview.title}. ` : ""}
            You will not be able to continue or retake it.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>
              Keep going
            </button>
            <button type="submit" className="btn-danger-solid">
              End call
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
};

export default InterviewSession;
