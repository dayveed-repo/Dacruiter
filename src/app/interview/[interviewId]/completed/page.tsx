import Logo from "@/app/components/Logo";
import SuccessInterview from "@/app/components/SuccessInterview";
import React from "react";

const CompletedInterview = () => {
  return (
    <main className="flex min-h-screen flex-col bg-app font-sans">
      <header className="flex h-16 items-center border-b border-hair px-5 md:px-10">
        <Logo />
      </header>

      <div className="grid flex-1 place-items-center p-6 md:p-10">
        <div className="flex max-w-[520px] flex-col items-center gap-5 text-center md:gap-[22px]">
          <SuccessInterview />

          <div className="flex flex-col gap-2.5">
            <h1 className="text-[28px] font-bold tracking-[-0.02em] md:text-4xl">
              Interview completed
            </h1>
            <p className="text-[15px] leading-relaxed text-mute md:text-base">
              Thanks for participating in this interview. The recruiter will review your
              application and contact you shortly.
            </p>
          </div>

          <p className="w-full border-t border-hair pt-[18px] text-[13px] text-mute">
            You can close this page now.
          </p>
        </div>
      </div>
    </main>
  );
};

export default CompletedInterview;
