"use client";
import moment from "moment";
import React from "react";
import toast from "react-hot-toast";
import { LuCopy, LuShare } from "react-icons/lu";

/** Link row with Copy and Share, shared by the create-success and detail screens. */
export const LinkActions = ({
  title,
  interviewId,
  size = "lg",
}: {
  title: string;
  interviewId: string;
  size?: "lg" | "sm";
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

  const big = size === "lg";

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <div
        title={interviewUrl}
        className={`num flex min-w-0 flex-1 basis-[220px] items-center truncate rounded-[10px] border border-line bg-app px-4 text-ink ${
          big ? "h-12 text-sm" : "h-9 rounded-lg px-3 text-xs text-soft"
        }`}
      >
        <span className="truncate">{shownUrl}</span>
      </div>
      <button onClick={handleCopyLink} className={big ? "btn !h-12" : "btn-ghost"} aria-label="Copy link">
        <LuCopy className={big ? "text-base" : "text-sm"} />
        {big ? "Copy link" : <span className="sr-only">Copy link</span>}
      </button>
      <button onClick={handleShare} className={big ? "btn-secondary !h-12" : "btn-ghost"}>
        <LuShare className={big ? "text-base" : "text-sm"} />
        Share
      </button>
    </div>
  );
};

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="panel flex flex-col gap-2 px-5 py-[18px]">
    <span className="cap">{label}</span>
    <b className="num text-[22px] font-medium text-white">{value}</b>
  </div>
);

const InterviewLink = ({
  title,
  duration,
  numOfQuestions,
  expDate,
  interviewId,
}: {
  title: string;
  duration: number | string;
  numOfQuestions: number;
  expDate: string;
  interviewId: string;
}) => {
  return (
    <div className="flex flex-col gap-7">
      <div className="panel flex flex-col gap-3.5 p-[22px]">
        <p className="cap">Interview link</p>
        <LinkActions title={title} interviewId={interviewId} />
        <p className="text-xs text-mute">
          Share opens your device&apos;s share sheet. Where that isn&apos;t available, it copies the
          link.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Stat label="Duration" value={`${duration} min`} />
        <Stat label="Questions" value={String(numOfQuestions)} />
        <Stat label="Expires" value={moment(expDate).format("DD MMM YYYY")} />
      </div>
    </div>
  );
};

export default InterviewLink;
