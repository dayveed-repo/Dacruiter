import React from "react";
import { LuCheck } from "react-icons/lu";

/** Lime check inside two soft rings. Static, no animation library. */
const SuccessInterview = () => {
  return (
    <div className="relative grid h-[120px] w-[120px] place-items-center" aria-hidden>
      <span className="absolute inset-0 rounded-full border border-signal/20" />
      <span className="absolute inset-4 rounded-full border border-signal/30" />
      <span className="grid h-16 w-16 place-items-center rounded-full bg-signal text-canvas">
        <LuCheck className="text-3xl" strokeWidth={2.6} />
      </span>
    </div>
  );
};

export default SuccessInterview;
