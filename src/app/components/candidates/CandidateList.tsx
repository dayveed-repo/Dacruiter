"use client";
import moment from "moment";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { authFetch } from "@/app/helpers/authFetch";
import { Tag } from "../ui/Tag";
import { Skeleton } from "../ui/Skeleton";
import {
  Candidate,
  VERDICTS,
  formatScore,
  getSessionBadge,
  getVerdict,
  isScored,
} from "./candidateState";

/** Retry scoring for a session. Shared by the table and the result page. */
export const useRetryScoring = (sessionId: string, onChanged?: () => void) => {
  const [retrying, setRetrying] = useState(false);

  const retry = async () => {
    setRetrying(true);
    try {
      const res = await authFetch("/api/rescore-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (data?.success) {
        toast.success("Scoring restarted. Refresh in a minute.");
        onChanged?.();
      } else {
        toast.error(data?.error || "Could not restart scoring");
      }
    } catch {
      toast.error("Could not restart scoring");
    }
    setRetrying(false);
  };

  return { retry, retrying };
};

const Row = ({
  candidate,
  interviewId,
  onChanged,
}: {
  candidate: Candidate;
  interviewId: string;
  onChanged?: () => void;
}) => {
  const { retry, retrying } = useRetryScoring(candidate.id, onChanged);
  const badge = getSessionBadge(candidate);
  const verdict = VERDICTS[getVerdict(candidate)];
  const href = `/manage-interview/${interviewId}/candidates/${candidate.id}`;

  return (
    <tr className="border-b border-hair last:border-0">
      <td className="px-5 py-3.5 text-sm font-medium">
        <Link href={href} className="hover:underline">
          {candidate.username || "Unknown"}
        </Link>
      </td>
      <td className="num whitespace-nowrap px-5 py-3.5 text-xs text-mute">
        {moment(candidate.created_at).format("DD MMM")} ·{" "}
        {candidate.startTime ? moment(candidate.startTime).format("HH:mm") : "--"}–
        {candidate.endTime ? moment(candidate.endTime).format("HH:mm") : "--"}
      </td>
      <td className="whitespace-nowrap px-5 py-3.5">
        {badge ? (
          <>
            <Tag tone={badge.tone}>{badge.label}</Tag>
            {badge.label === "Scoring failed" && (
              <button
                onClick={retry}
                disabled={retrying}
                className="ml-2 cursor-pointer text-xs font-medium text-signal hover:underline disabled:opacity-60"
              >
                {retrying ? "Retrying…" : "Retry"}
              </button>
            )}
          </>
        ) : (
          <Tag tone={verdict.tone}>{verdict.label}</Tag>
        )}
      </td>
      <td className="num px-5 py-3.5 text-right text-[15px] text-white">
        {isScored(candidate) ? (
          <>
            {formatScore(candidate)}
            <i className="text-xs not-italic text-dim">/10</i>
          </>
        ) : (
          <span className="text-mute">–</span>
        )}
      </td>
      <td className="whitespace-nowrap px-5 py-3.5 text-right">
        <Link href={href} className="text-[13px] font-medium text-signal hover:underline">
          View result
        </Link>
      </td>
    </tr>
  );
};

export const CandidateRowsSkeleton = ({ rows = 4 }: { rows?: number }) => (
  <tbody role="status" aria-label="Loading candidates">
    {Array.from({ length: rows }).map((_, i) => (
      <tr key={i} className="border-b border-hair last:border-0">
        <td className="px-5 py-4"><Skeleton className="h-4 w-28" /></td>
        <td className="px-5 py-4"><Skeleton className="h-3 w-32" /></td>
        <td className="px-5 py-4"><Skeleton className="h-[22px] w-20" /></td>
        <td className="px-5 py-4"><Skeleton className="ml-auto h-4 w-10" /></td>
        <td className="px-5 py-4"><Skeleton className="ml-auto h-3 w-16" /></td>
      </tr>
    ))}
  </tbody>
);

const CandidateList = ({
  candidates,
  interviewId,
  loading,
  onChanged,
}: {
  candidates: Candidate[];
  interviewId: string;
  loading?: boolean;
  onChanged?: () => void;
}) => {
  const th = "cap px-5 py-2.5 text-left font-medium border-b border-edge";
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] border-collapse">
        <thead>
          <tr>
            <th className={th}>Candidate</th>
            <th className={th}>Date · time</th>
            <th className={th}>Result</th>
            <th className={`${th} text-right`}>Score</th>
            <th className={th} />
          </tr>
        </thead>
        {loading ? (
          <CandidateRowsSkeleton />
        ) : (
          <tbody>
            {candidates.map((candidate) => (
              <Row
                key={candidate.id}
                candidate={candidate}
                interviewId={interviewId}
                onChanged={onChanged}
              />
            ))}
          </tbody>
        )}
      </table>
    </div>
  );
};

export default CandidateList;
