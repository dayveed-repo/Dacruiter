"use client";
import { FormType } from "@/app/types";
import { authFetch } from "@/app/helpers/authFetch";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { LuArrowRight, LuCheck, LuChevronDown } from "react-icons/lu";
import Spinner from "../Spinner";
import { Skeleton } from "../ui/Skeleton";
import { interviewTypes } from "@/app/helpers/constants";

type SkillGroup = { title: string; tools: string[] };
type Errors = Partial<Record<"title" | "description" | "interviewTypes" | "maxApplicants", string>>;

const DURATIONS = ["5", "15", "30", "45", "60", "90", "120"];

const Chip = ({
  on,
  onClick,
  small,
  children,
}: {
  on: boolean;
  onClick: () => void;
  small?: boolean;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    aria-pressed={on}
    onClick={onClick}
    className={`chip ${small ? "chip-sm" : ""} ${on ? "chip-on" : ""}`}
  >
    {on && <LuCheck className="text-xs" strokeWidth={3} />}
    {children}
  </button>
);

const NewInterViewStep1 = ({
  formDetails,
  setformDetails,
  setgeneratedQuestions,
  setCurrentStep,
  setCachedOtherSkills,
  cachedOtherSkills,
}: {
  formDetails: FormType;
  setformDetails: React.Dispatch<React.SetStateAction<FormType>>;
  setgeneratedQuestions: React.Dispatch<React.SetStateAction<any[]>>;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  cachedOtherSkills: SkillGroup[] | never[];
  setCachedOtherSkills: React.Dispatch<React.SetStateAction<SkillGroup[] | never[]>>;
}) => {
  const [formData, setformData] = useState<FormType>(
    formDetails || {
      title: "",
      description: "",
      limitedApplicants: false,
      maxApplicants: 20,
      interviewTypes: [],
      duration: "30",
      otherSkills: [],
    }
  );

  const [otherSkills, setotherSkills] = useState<SkillGroup[] | never[]>(cachedOtherSkills || []);
  const [genratingQuestions, setgenratingQuestions] = useState(false);
  const [fetchingOtherSkills, setfetchingOtherSkills] = useState(false);
  const [skillsFailed, setSkillsFailed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const clearError = (key: keyof Errors) =>
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));

  const handleTypesSelection = (field: "interviewTypes" | "otherSkills", val: string) => {
    setformData({
      ...formData,
      [field]: formData[field].includes(val)
        ? formData[field].filter((t) => t !== val)
        : [...formData[field], val],
    });
    if (field === "interviewTypes") clearError("interviewTypes");
  };

  const handleInputChange = (
    field: "title" | "description" | "maxApplicants" | "duration",
    val: string
  ) => {
    if (field === "title" || field === "description") {
      // The suggested skills were based on the old text, so they go too.
      setformData({ ...formData, [field]: val, otherSkills: [] });
      setotherSkills([]);
      setSkillsFailed(false);
      clearError(field);
    } else {
      setformData({ ...formData, [field]: field === "maxApplicants" ? Number(val) : val });
      if (field === "maxApplicants") clearError("maxApplicants");
    }
  };

  const fetchOtherSkills = async () => {
    setfetchingOtherSkills(true);
    setSkillsFailed(false);
    try {
      const response = await authFetch("/api/get-skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
        }),
      });

      const data = await response.json();
      if (data && data?.skills && data?.skills?.length > 0) {
        setotherSkills(data.skills);
        setCachedOtherSkills(data.skills);
      } else {
        setSkillsFailed(true);
      }
    } catch (error) {
      console.error("Failed to fetch skills", error);
      setSkillsFailed(true);
    }
    setfetchingOtherSkills(false);
  };

  const generateQuestions = async () => {
    const next: Errors = {};
    if (!formData.title.trim()) next.title = "Job title is required";
    if (!formData.description.trim()) next.description = "Job description is required";
    if (!formData.interviewTypes.length) next.interviewTypes = "Pick at least one interview type";
    if (formData.limitedApplicants && !formData.maxApplicants) next.maxApplicants = "Enter a number of applicants";

    setErrors(next);
    const firstInvalid = (["title", "description", "interviewTypes", "maxApplicants"] as const).find(
      (k) => next[k]
    );
    if (firstInvalid) {
      document.getElementById(`f-${firstInvalid}`)?.focus();
      return;
    }

    try {
      setgenratingQuestions(true);

      const response = await authFetch("/api/generate-questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();
      if (data && data?.questions) {
        setgeneratedQuestions(data.questions);
        setformDetails(formData);
        setgenratingQuestions(false);
        setCurrentStep(2);
        toast.success("Questions generated successfully");
      } else {
        setgenratingQuestions(false);
        toast.error("Failed to generate questions");
      }
    } catch (error) {
      console.log("Error generating questions:", error);
      setgenratingQuestions(false);
      toast.error("An error occurred while generating questions");
    }
  };

  // Suggest skills once there is a title and description, after the user pauses.
  useEffect(() => {
    if (formData.title && formData.description && !otherSkills.length && !skillsFailed) {
      const t = setTimeout(fetchOtherSkills, 3000);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.title, formData.description, otherSkills.length, skillsFailed]);

  return (
    <div className="mx-auto flex max-w-[720px] flex-col gap-[26px]">
      <div>
        <h1 className="text-[28px] font-bold tracking-[-0.02em]">Interview details</h1>
        <p className="mt-1.5 text-[15px] text-mute">
          Tell the AI about the role. It uses this to suggest skills and write the questions.
        </p>
      </div>

      <div className="panel flex flex-col gap-[22px] p-6">
        <div>
          <label className="label" htmlFor="f-title">
            Job title
          </label>
          <input
            id="f-title"
            type="text"
            className={`field ${errors.title ? "field-invalid" : ""}`}
            aria-invalid={!!errors.title}
            value={formData.title}
            onChange={(e) => handleInputChange("title", e.target.value)}
            placeholder="e.g. Junior Software Engineer"
          />
          {errors.title && <p className="error-text">{errors.title}</p>}
        </div>

        <div>
          <label className="label" htmlFor="f-description">
            Job description
          </label>
          <textarea
            id="f-description"
            className={`field ${errors.description ? "field-invalid" : ""}`}
            aria-invalid={!!errors.description}
            value={formData.description}
            onChange={(e) => handleInputChange("description", e.target.value)}
            placeholder="e.g. We are looking for a skilled frontend developer..."
            rows={5}
          />
          {errors.description && <p className="error-text">{errors.description}</p>}
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
            <input
              type="checkbox"
              className="peer sr-only"
              checked={formData.limitedApplicants}
              onChange={() =>
                setformData({ ...formData, limitedApplicants: !formData.limitedApplicants })
              }
            />
            <span
              aria-hidden
              className={`grid h-[18px] w-[18px] place-items-center rounded-[5px] border transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-signal ${
                formData.limitedApplicants ? "border-signal bg-signal" : "border-line bg-[#0e1117]"
              }`}
            >
              {formData.limitedApplicants && (
                <LuCheck className="text-xs text-canvas" strokeWidth={3.2} />
              )}
            </span>
            Limit the number of applicants
          </label>

          {formData.limitedApplicants && (
            <div className="pl-7">
              <label className="label !font-normal !text-mute" htmlFor="f-maxApplicants">
                Maximum number of applicants
              </label>
              <input
                id="f-maxApplicants"
                type="number"
                min={1}
                className={`field num w-40 ${errors.maxApplicants ? "field-invalid" : ""}`}
                aria-invalid={!!errors.maxApplicants}
                value={formData.maxApplicants || ""}
                onChange={(e) => handleInputChange("maxApplicants", e.target.value)}
              />
              {errors.maxApplicants && <p className="error-text">{errors.maxApplicants}</p>}
            </div>
          )}
        </div>
      </div>

      <div className="panel flex flex-col gap-[22px] p-6">
        <div>
          <span className="label" id="f-interviewTypes-label">
            Interview type <span className="font-normal text-mute">· pick one or more</span>
          </span>
          <div
            id="f-interviewTypes"
            tabIndex={-1}
            role="group"
            aria-labelledby="f-interviewTypes-label"
            className="flex flex-wrap gap-2 outline-none"
          >
            {interviewTypes.map((type) => (
              <Chip
                key={type}
                on={formData.interviewTypes.includes(type)}
                onClick={() => handleTypesSelection("interviewTypes", type)}
              >
                {type}
              </Chip>
            ))}
          </div>
          {errors.interviewTypes && <p className="error-text">{errors.interviewTypes}</p>}
        </div>

        {(fetchingOtherSkills || otherSkills.length > 0 || skillsFailed) && (
          <div className="border-t border-edge pt-5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <span className="label !mb-0">
                Technical skills and tools <span className="font-normal text-mute">· optional</span>
              </span>
              {otherSkills.length > 0 && (
                <span className="cap !text-signal">Suggested by AI from the role</span>
              )}
            </div>

            {fetchingOtherSkills ? (
              <div role="status" aria-label="Fetching relevant skills" className="space-y-3">
                {[0, 1].map((row) => (
                  <div key={row} className="space-y-2">
                    <Skeleton className="h-3 w-20" />
                    <div className="flex flex-wrap gap-2">
                      {[64, 88, 52, 76].map((w, i) => (
                        <div
                          key={i}
                          aria-hidden
                          className="skeleton h-7 rounded-full"
                          style={{ width: w }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : skillsFailed ? (
              <p className="text-[13px] text-mute">
                Couldn&apos;t load suggestions. You can continue without them, or{" "}
                <button
                  type="button"
                  onClick={fetchOtherSkills}
                  className="cursor-pointer font-medium text-signal hover:underline"
                >
                  try again
                </button>
                .
              </p>
            ) : (
              <div className="space-y-3.5">
                {otherSkills.map((skill) => (
                  <div key={skill.title}>
                    <p className="cap mb-2">{skill?.title}</p>
                    <div className="flex flex-wrap gap-2">
                      {skill.tools.map((tool) => (
                        <Chip
                          key={tool}
                          small
                          on={formData.otherSkills.includes(tool)}
                          onClick={() => handleTypesSelection("otherSkills", tool)}
                        >
                          {tool}
                        </Chip>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="border-t border-edge pt-5">
          <label className="label" htmlFor="f-duration">
            Interview duration
          </label>
          <div className="relative w-[220px]">
            <select
              id="f-duration"
              className="field cursor-pointer appearance-none !pr-9"
              value={formData.duration}
              onChange={(e) => handleInputChange("duration", e.target.value)}
            >
              {DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d} minutes
                </option>
              ))}
            </select>
            <LuChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-mute" />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        {genratingQuestions ? (
          <div
            role="status"
            className="flex h-11 items-center gap-2.5 rounded-[10px] border border-signal/40 bg-signal/10 px-[18px] text-[13px] font-medium text-signal"
          >
            <Spinner />
            Writing questions for {formData.title || "this role"}…
          </div>
        ) : (
          <button onClick={generateQuestions} className="btn btn-lg">
            Generate questions
            <LuArrowRight className="text-base" strokeWidth={2.2} />
          </button>
        )}
      </div>
    </div>
  );
};

export default NewInterViewStep1;
