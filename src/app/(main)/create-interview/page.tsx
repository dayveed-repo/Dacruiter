"use client";
import NewInterViewStep1 from "@/app/components/interview/NewInterViewStep1";
import NewInterviewStep2 from "@/app/components/interview/NewInterviewStep2";
import NewInterviewStep3 from "@/app/components/interview/NewInterviewStep3";
import Stepper from "@/app/components/Stepper";
import { Crumbs, HeaderSlot } from "@/app/components/shell/ShellContext";
import { FormType } from "@/app/types";
import React, { useState } from "react";

const CreateInterview = () => {
  const [currentStep, setcurrentStep] = useState(1);
  const [formDetails, setformDetails] = useState<FormType>({
    title: "",
    description: "",
    limitedApplicants: false,
    maxApplicants: 20,
    interviewTypes: [],
    duration: "30",
    otherSkills: [],
  });
  const [generatedQuestions, setgeneratedQuestions] = useState<any[]>([]);
  const [savedInterview, setsavedInterview] = useState<null | {
    [key: string]: any;
  }>(null);
  const [otherCachedSkills, setotherCachedSkills] = useState<
    { title: string; tools: string[] }[] | never[]
  >([]);

  return (
    <>
      <HeaderSlot>
        <div className="flex w-full min-w-0 items-center justify-between gap-4">
          <Crumbs items={["My interviews", "New interview"]} />
          <Stepper currentStep={currentStep} />
        </div>
      </HeaderSlot>

      {currentStep === 1 ? (
        <NewInterViewStep1
          cachedOtherSkills={otherCachedSkills}
          setCachedOtherSkills={setotherCachedSkills}
          setformDetails={setformDetails}
          formDetails={formDetails}
          setgeneratedQuestions={setgeneratedQuestions}
          setCurrentStep={setcurrentStep}
        />
      ) : currentStep === 2 ? (
        <NewInterviewStep2
          generatedQuestions={generatedQuestions}
          setgeneratedQuestions={setgeneratedQuestions}
          setCurrentStep={setcurrentStep}
          setSavedInterview={setsavedInterview}
          formData={formDetails}
        />
      ) : currentStep === 3 ? (
        <NewInterviewStep3 interview={savedInterview} />
      ) : null}
    </>
  );
};

export default CreateInterview;
