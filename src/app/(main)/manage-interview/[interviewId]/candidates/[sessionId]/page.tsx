"use client";
import moment from "moment";
import Link from "next/link";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import { LuArrowLeft, LuPlay } from "react-icons/lu";
import { Crumbs, HeaderSlot } from "@/app/components/shell/ShellContext";
import { Tag } from "@/app/components/ui/Tag";
import { Skeleton } from "@/app/components/ui/Skeleton";
import Avatar from "@/app/components/ui/Avatar";
import Spinner from "@/app/components/Spinner";
import { supabase } from "@/app/config/superbase.config";
import { authFetch } from "@/app/helpers/authFetch";
import { useRetryScoring } from "@/app/components/candidates/CandidateList";
import {
  Candidate,
  VERDICTS,
  formatScore,
  getSessionBadge,
  getVerdict,
  isScored,
} from "@/app/components/candidates/candidateState";

const DIMENSIONS: { key: string; label: string }[] = [
  { key: "technicalSkills", label: "Technical skills" },
  { key: "communication", label: "Communication" },
  { key: "problemSolving", label: "Problem solving" },
  { key: "experience", label: "Experience" },
];

const NOT_READY_COPY: Record<string, string> = {
  "In progress": "This interview is still in progress or the call has not been reported yet.",
  "Scoring…": "The interview is being scored. This usually takes under a minute.",
  "No responses": "No candidate responses were recorded, so there is nothing to score.",
};

const ScoreBar = ({ label, score }: { label: string; score: number }) => (
  <div className="flex flex-col gap-2.5 px-[18px] py-4">
    <div className="flex items-baseline justify-between">
      <span className="text-sm">{label}</span>
      <b className="num text-lg font-medium text-white">{score}</b>
    </div>
    <div className="h-1.5 overflow-hidden rounded-[3px] bg-hair">
      <span
        className="block h-full rounded-[3px] bg-signal"
        style={{ width: `${Math.max(0, Math.min(10, score)) * 10}%` }}
      />
    </div>
  </div>
);

const CandidateResultPage = () => {
  const { interviewId, sessionId } = useParams();
  const iid = interviewId as string;
  const sid = sessionId as string;

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [interviewTitle, setInterviewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [transcripts, setTranscripts] = useState<any[]>([]);
  const [loadingTranscript, setLoadingTranscript] = useState(true);

  const load = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const [candRes, intRes] = await Promise.all([
        authFetch(
          `/api/get-candidates?interviewId=${encodeURIComponent(iid)}&sessionId=${encodeURIComponent(sid)}&limit=1`
        ),
        authFetch(`/api/get-interview?interviewId=${encodeURIComponent(iid)}`),
      ]);
      const candData = await candRes.json();
      const intData = await intRes.json();
      if (candData?.candidates?.[0]) {
        setCandidate(candData.candidates[0]);
      } else {
        setFailed(true);
      }
      setInterviewTitle(intData?.interview?.title || "");
    } catch (error) {
      console.error("Error loading candidate:", error);
      setFailed(true);
    }
    setLoading(false);
  };

  const loadTranscript = async () => {
    setLoadingTranscript(true);
    try {
      const { data, error } = await supabase
        .from("transcripts")
        .select("*")
        .eq("interviewSessionId", sid)
        .order("id", { ascending: true });
      if (error) console.error("Error fetching transcripts:", error);
      setTranscripts(data || []);
    } catch (error) {
      console.error("Error fetching transcripts:", error);
    }
    setLoadingTranscript(false);
  };

  useEffect(() => {
    load();
    loadTranscript();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { retry, retrying } = useRetryScoring(sid, load);

  const backHref = `/manage-interview/${iid}`;
  const feedback = candidate?.feedback || {};
  const scored = candidate ? isScored(candidate) : false;
  const badge = candidate ? getSessionBadge(candidate) : null;
  const verdict = candidate ? VERDICTS[getVerdict(candidate)] : VERDICTS.review;

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-[22px]">
      <HeaderSlot>
        <Crumbs
          items={["My interviews", interviewTitle || "Interview", candidate?.username || "Candidate"]}
        />
      </HeaderSlot>

      <Link href={backHref} className="inline-flex w-fit items-center gap-1.5 text-[13px] text-mute hover:text-ink">
        <LuArrowLeft className="text-sm" />
        Back to interview
      </Link>

      {loading ? (
        <div className="space-y-5" role="status" aria-label="Loading result">
          <Skeleton className="h-[112px] w-full rounded-xl" />
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <Skeleton className="h-[320px] rounded-xl" />
            <Skeleton className="h-[320px] rounded-xl" />
          </div>
        </div>
      ) : failed || !candidate ? (
        <div className="panel-dashed flex flex-col items-start gap-3 p-6">
          <p className="text-sm font-semibold">Couldn&apos;t load this result</p>
          <p className="text-[13px] text-mute">
            It may not exist, or it belongs to another account.
          </p>
          <button onClick={load} className="btn-secondary">
            Try again
          </button>
        </div>
      ) : (
        <>
          <section className="panel flex flex-wrap items-center justify-between gap-6 p-6">
            <div className="flex items-center gap-4">
              <Avatar name={candidate.username} className="h-[52px] w-[52px] text-[17px]" />
              <div className="flex min-w-0 flex-col gap-1.5">
                <h1 className="text-[26px] font-bold leading-tight tracking-[-0.02em]">
                  {candidate.username || "Unknown"}
                </h1>
                <p className="num break-all text-xs leading-relaxed text-mute">
                  {candidate.userEmail} · {moment(candidate.created_at).format("DD MMM YYYY")} ·{" "}
                  {candidate.startTime ? moment(candidate.startTime).format("HH:mm") : "--"}–
                  {candidate.endTime ? moment(candidate.endTime).format("HH:mm") : "--"}
                  {candidate.endedReason
                    ? ` · Ended: ${String(candidate.endedReason).replace(/-/g, " ")}`
                    : ""}
                </p>
                {candidate.recordingUrl && (
                  <a
                    href={candidate.recordingUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-[13px] font-medium text-signal hover:underline"
                  >
                    <LuPlay className="text-sm" />
                    Listen to recording
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center gap-[22px]">
              {scored ? (
                <>
                  <div className="text-right">
                    <p className="cap">Average score</p>
                    <p className="num mt-1 text-[40px] leading-[1.1] text-white">
                      {formatScore(candidate)}
                      <span className="text-lg text-dim">/10</span>
                    </p>
                  </div>
                  <Tag tone={verdict.tone} className="!h-[30px] !text-xs">
                    {verdict.label}
                  </Tag>
                </>
              ) : (
                badge && (
                  <Tag tone={badge.tone} className="!h-[30px] !text-xs">
                    {badge.label}
                  </Tag>
                )
              )}
            </div>
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col gap-5">
              {!scored && badge ? (
                <section className="panel flex flex-col items-start gap-3 p-5">
                  <Tag tone={badge.tone}>{badge.label}</Tag>
                  <p className="text-sm leading-relaxed text-mute">
                    {badge.label === "Scoring failed"
                      ? `Scoring failed${candidate.scoringError ? `: ${candidate.scoringError}` : ""}.`
                      : NOT_READY_COPY[badge.label]}
                  </p>
                  {badge.label === "Scoring failed" && (
                    <button onClick={retry} disabled={retrying} className="btn-ghost">
                      {retrying ? (
                        <>
                          <Spinner /> Retrying…
                        </>
                      ) : (
                        "Retry scoring"
                      )}
                    </button>
                  )}
                  {badge.label === "Scoring…" && (
                    <div className="w-full space-y-2" role="status" aria-label="Scoring">
                      <Skeleton className="h-2 w-[90%]" />
                      <Skeleton className="h-2 w-[70%]" />
                    </div>
                  )}
                </section>
              ) : (
                <>
                  <section className="panel grid grid-cols-1 overflow-hidden sm:grid-cols-2">
                    {DIMENSIONS.map((d, i) => (
                      <div
                        key={d.key}
                        className={`${i % 2 === 0 ? "sm:border-r" : ""} ${
                          i < 2 ? "border-b" : ""
                        } border-hair ${i === 2 || i === 3 ? "sm:border-b-0" : ""}`}
                      >
                        <ScoreBar label={d.label} score={Number(feedback?.rating?.[d.key] || 0)} />
                      </div>
                    ))}
                  </section>

                  <section className="panel flex flex-col gap-[18px] px-[22px] py-5">
                    <h2 className="text-base font-semibold">Performance summary</h2>
                    <p className="text-[15px] leading-[1.6] text-[#d3d6dd]">{feedback.summary || ""}</p>
                    <div className="grid gap-[18px] sm:grid-cols-2">
                      {feedback.strengths?.length > 0 && (
                        <div className="flex flex-col gap-2.5">
                          <p className="cap !text-ok">Strengths</p>
                          <ul className="flex flex-col gap-2">
                            {feedback.strengths.map((s: string, i: number) => (
                              <li key={i} className="flex gap-2.5 text-sm leading-normal">
                                <span className="text-ok">+</span>
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {feedback.concerns?.length > 0 && (
                        <div className="flex flex-col gap-2.5">
                          <p className="cap !text-warn">Concerns</p>
                          <ul className="flex flex-col gap-2">
                            {feedback.concerns.map((s: string, i: number) => (
                              <li key={i} className="flex gap-2.5 text-sm leading-normal">
                                <span className="text-warn">–</span>
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </section>

                  {feedback.questions?.length > 0 && (
                    <section className="panel overflow-hidden">
                      <h2 className="px-[18px] pb-3.5 pt-[18px] text-base font-semibold">
                        Question breakdown
                      </h2>
                      {feedback.questions.map((q: any) => (
                        <div key={q.index} className="flex flex-col gap-2.5 border-t border-hair px-[18px] py-4">
                          <div className="flex items-start justify-between gap-4">
                            <p className="text-sm font-medium leading-normal">
                              {q.index}. {q.question}
                            </p>
                            <span
                              className={`num whitespace-nowrap text-[15px] ${
                                q.answered ? "text-white" : "text-mute"
                              }`}
                            >
                              {q.answered ? `${q.score}/10` : "Not answered"}
                            </span>
                          </div>
                          {q.answered && (
                            <>
                              <p className="text-sm leading-normal text-mute">{q.rationale}</p>
                              {q.evidence?.map((e: string, i: number) => (
                                <p
                                  key={i}
                                  className="border-l-2 border-signal/45 py-0.5 pl-2.5 text-[13px] italic leading-normal text-soft"
                                >
                                  &ldquo;{e}&rdquo;
                                </p>
                              ))}
                              <p className="num text-[11px] text-mute">
                                Confidence {Math.round((q.confidence || 0) * 100)}%
                                {!q.evidence?.length ? " (no verifiable quote)" : ""}
                              </p>
                            </>
                          )}
                        </div>
                      ))}
                    </section>
                  )}

                  <section className="flex flex-col gap-2.5">
                    <div
                      className={`flex flex-col gap-1.5 rounded-xl border px-5 py-[18px] ${verdict.bg} ${verdict.border}`}
                    >
                      <p className={`cap ${verdict.text}`}>Suggested next step · {verdict.label}</p>
                      <p className="text-[15px] leading-relaxed text-ink">
                        {feedback.recommendationMsg || ""}
                      </p>
                    </div>
                    <p className="text-xs leading-normal text-mute">
                      This is an AI suggestion to help you prioritise. It should not be the sole
                      basis for a hiring decision. Please review the transcript or recording.
                    </p>
                  </section>
                </>
              )}
            </div>

            <section className="panel flex max-h-[80vh] flex-col gap-4 px-5 py-[18px] lg:sticky lg:top-0">
              <h2 className="text-base font-semibold">Transcript</h2>
              <div className="flex min-h-0 flex-col gap-4 overflow-y-auto pr-1">
                {loadingTranscript ? (
                  <div role="status" aria-label="Loading transcript" className="space-y-4">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="space-y-2">
                        <Skeleton className="h-3 w-20" />
                        <Skeleton className="h-3 w-full" />
                        <Skeleton className="h-3 w-4/5" />
                      </div>
                    ))}
                  </div>
                ) : transcripts.length ? (
                  transcripts.map((tran) => {
                    const isCandidate = tran.messageSource === "user";
                    return (
                      <div key={tran.id} className="flex flex-col gap-1">
                        <span
                          className={`font-mono text-[11px] font-medium uppercase tracking-[0.05em] ${
                            isCandidate ? "text-mute" : "text-signal"
                          }`}
                        >
                          {isCandidate ? candidate.username : "AI interviewer"}
                        </span>
                        <p
                          className={`text-sm leading-[1.55] ${
                            isCandidate ? "text-[#d3d6dd]" : "text-ink"
                          }`}
                        >
                          {tran.message}
                        </p>
                      </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-mute">No transcript available yet.</p>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};

export default CandidateResultPage;
