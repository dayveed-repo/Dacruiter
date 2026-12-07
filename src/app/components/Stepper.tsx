"use client";
import React from "react";
import { LuCheck } from "react-icons/lu";

const STEPS = ["Details", "Questions", "Share"];

const Stepper = ({ currentStep }: { currentStep: number; numberOfSteps?: number }) => {
  return (
    <ol className="flex items-center gap-3 md:gap-[18px]" aria-label="Progress">
      {STEPS.map((label, index) => {
        const n = index + 1;
        const done = n < currentStep;
        const current = n === currentStep;
        return (
          <React.Fragment key={label}>
            {index > 0 && (
              <li aria-hidden className={`h-px w-4 md:w-7 ${n <= currentStep ? "bg-signal" : "bg-line"}`} />
            )}
            <li
              aria-current={current ? "step" : undefined}
              className={`flex items-center gap-2.5 text-[13px] font-medium ${
                current ? "text-white" : "text-mute"
              }`}
            >
              <span
                className={`num grid h-6 w-6 place-items-center rounded-full border text-xs ${
                  current
                    ? "border-signal bg-signal text-canvas"
                    : done
                    ? "border-signal text-signal"
                    : "border-line"
                }`}
              >
                {done ? <LuCheck strokeWidth={3} className="text-xs" /> : n}
              </span>
              <span className={current ? "" : "hidden sm:inline"}>{label}</span>
            </li>
          </React.Fragment>
        );
      })}
    </ol>
  );
};

export default Stepper;
