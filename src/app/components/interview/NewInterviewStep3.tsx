import React from "react";
import Link from "next/link";
import { LuCheck } from "react-icons/lu";
import { getInterviewCredits } from "@/app/helpers/general";
import InterviewLink from "./InterviewLink";

const NewInterviewStep3 = ({
  interview,
}: {
  interview: null | { [key: string]: any };
}) => {
  const credits = getInterviewCredits(Number(interview?.numberOfQuestions || 0)) || 1;

  return (
    <div className="mx-auto flex max-w-[680px] flex-col gap-7 py-6 md:py-12">
      <div className="flex flex-col gap-4">
        <span
          aria-hidden
          className="grid h-[52px] w-[52px] place-items-center rounded-[14px] bg-signal/12"
        >
          <LuCheck className="text-[26px] text-signal" strokeWidth={2.4} />
        </span>
        <div>
          <p className="cap !text-signal">
            Interview created · {credits} credit{credits === 1 ? "" : "s"} used
          </p>
          <h1 className="mt-2 text-[32px] font-bold leading-tight tracking-[-0.02em]">
            {interview?.title ? `${interview.title} is live` : "Your interview is live"}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-mute">
            Share the link with candidates. Anyone with it can take the interview until it expires,
            reaches its applicant limit, or you close it.
          </p>
        </div>
      </div>

      <InterviewLink
        title={interview?.title}
        duration={interview?.duration || 0}
        expDate={interview?.expiresAt}
        interviewId={interview?.interviewId || ""}
        numOfQuestions={interview?.numberOfQuestions || 0}
      />

      <div className="flex flex-wrap gap-2.5">
        <Link
          href={`/manage-interview/${interview?.interviewId || ""}`}
          className="btn-secondary h-11"
        >
          View interview
        </Link>
        <Link href="/interviews" className="btn-ghost !h-11 !border-transparent !text-mute hover:!text-ink">
          Back to my interviews
        </Link>
      </div>
    </div>
  );
};

export default NewInterviewStep3;
