import moment from "moment";
import Link from "next/link";
import React from "react";
import toast from "react-hot-toast";
import { LuCopy, LuShare } from "react-icons/lu";
import { InterviewStatusTag } from "../ui/Tag";
import { Skeleton } from "../ui/Skeleton";

export const InterviewCardSkeleton = () => (
  <div className="panel flex flex-col gap-3.5 p-5" role="status" aria-label="Loading interview">
    <div className="flex items-start justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-3 w-28" />
      </div>
      <Skeleton className="h-[22px] w-14" />
    </div>
    <div className="space-y-2">
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-4/5" />
    </div>
    <Skeleton className="h-3 w-56" />
    <Skeleton className="h-[34px] w-full" />
  </div>
);

const InterviewCard = ({
  title,
  description,
  duration,
  createdAt,
  status,
  interviewId,
  numberOfQuestions,
  allowViewDetails,
  numberOfCandidates,
}: {
  title: string;
  description: string;
  status: string;
  duration: string;
  createdAt: string;
  interviewId: string;
  numberOfQuestions: number;
  allowViewDetails?: boolean;
  numberOfCandidates?: number;
}) => {
  const interviewUrl = `${process.env.NEXT_PUBLIC_WEB_URL}/interview/${interviewId}`;
  const shownUrl = interviewUrl.replace(/^https?:\/\//, "");

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(interviewUrl);
      toast.success("Link copied to clipboard");
    } catch (err) {
      toast.error("Failed to copy link");
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${title} Interview Link`,
          url: interviewUrl,
        });
      } catch (err) {
        // The user closed the share sheet.
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <article className="panel flex flex-col gap-3.5 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-[17px] font-semibold">{title}</h2>
          <p className="num mt-1 text-xs text-mute">
            Created {moment(createdAt).format("DD MMM YYYY")}
          </p>
        </div>
        <InterviewStatusTag status={status} />
      </div>

      <p className="min-h-[42px] text-sm leading-normal text-mute">
        {description.length > 100 ? description.slice(0, 100) + "…" : description}
      </p>

      <div className="num flex flex-wrap gap-x-[18px] gap-y-1 text-xs text-mute">
        <span>
          <b className="font-medium text-ink">{duration}</b> min
        </span>
        <span>
          <b className="font-medium text-ink">{numberOfQuestions}</b> questions
        </span>
        {allowViewDetails && (
          <span>
            <b className="font-medium text-ink">{numberOfCandidates ?? 0}</b>{" "}
            {numberOfCandidates === 1 ? "candidate" : "candidates"}
          </span>
        )}
      </div>

      <div className="flex h-[34px] items-center gap-2 rounded-lg border border-edge bg-app pl-3 pr-1">
        <Link
          href={interviewUrl}
          target="_blank"
          title={interviewUrl}
          className="num min-w-0 flex-1 truncate text-xs text-mute hover:text-ink"
        >
          {shownUrl}
        </Link>
        <button
          onClick={handleCopyLink}
          aria-label="Copy interview link"
          className="grid h-[26px] w-[26px] shrink-0 cursor-pointer place-items-center rounded-md bg-raised text-ink transition-colors hover:bg-line"
        >
          <LuCopy className="text-sm" />
        </button>
      </div>

      <div className="flex justify-end gap-2">
        <button onClick={handleShare} className="btn-ghost">
          <LuShare className="text-sm" />
          Share
        </button>

        {allowViewDetails && (
          <Link
            href={`/manage-interview/${interviewId}`}
            className="btn-ghost border-signal text-signal hover:bg-signal/10"
          >
            View
          </Link>
        )}
      </div>
    </article>
  );
};

export default InterviewCard;
