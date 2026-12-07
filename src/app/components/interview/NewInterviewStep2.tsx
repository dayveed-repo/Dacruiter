"use client";
import { FormType } from "@/app/types";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  LuArrowDown,
  LuArrowUp,
  LuCheck,
  LuChevronDown,
  LuCopy,
  LuInfo,
  LuPlus,
  LuTrash2,
} from "react-icons/lu";
import { interviewTypes } from "@/app/helpers/constants";
import { getInterviewCredits } from "@/app/helpers/general";
import {
  InterviewQuestion,
  MAX_PROBE_LENGTH,
  MAX_QUESTIONS,
  MAX_QUESTION_LENGTH,
  MAX_RUBRIC_LENGTH,
  sanitizeQuestions,
} from "@/app/helpers/questions";
import { authFetch } from "@/app/helpers/authFetch";
import { refreshUser } from "@/app/hooks/getUser";
import Spinner from "../Spinner";
import { TYPE_TONE } from "../ui/Tag";

type Item = InterviewQuestion & { _id?: string };

const TONE_CLASS: Record<string, string> = {
  info: "tag-info",
  active: "tag-active",
  warn: "tag-warn",
  ok: "tag-ok",
  neutral: "tag-neutral",
};

const newId = () => Math.random().toString(36).slice(2, 10);

const NewInterviewStep2 = ({
  generatedQuestions,
  setCurrentStep,
  formData,
  setgeneratedQuestions,
  setSavedInterview,
}: {
  generatedQuestions: InterviewQuestion[];
  setgeneratedQuestions: React.Dispatch<React.SetStateAction<any[]>>;
  setCurrentStep: React.Dispatch<React.SetStateAction<number>>;
  setSavedInterview: React.Dispatch<React.SetStateAction<null | { [key: string]: any }>>;
  formData: FormType;
}) => {
  const [creating, setcreating] = useState(false);
  const [openRubric, setOpenRubric] = useState<Record<string, boolean>>({});
  const [focusId, setFocusId] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);

  const items = generatedQuestions as Item[];

  // Stable ids so open panels and focus follow a question when it is reordered.
  useEffect(() => {
    if (items.some((q) => !q._id)) {
      setgeneratedQuestions((prev) => prev.map((q) => (q._id ? q : { ...q, _id: newId() })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generatedQuestions]);

  const update = (id: string | undefined, patch: Partial<Item>) =>
    setgeneratedQuestions((prev) => prev.map((q) => (q._id === id ? { ...q, ...patch } : q)));

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    setgeneratedQuestions((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const duplicate = (index: number) => {
    if (items.length >= MAX_QUESTIONS) {
      return toast.error(`An interview can have at most ${MAX_QUESTIONS} questions`);
    }
    const copy: Item = { ...items[index], _id: newId(), source: "custom" };
    setgeneratedQuestions((prev) => [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)]);
    setFocusId(copy._id!);
  };

  const remove = (index: number) => {
    const removed = items[index];
    setgeneratedQuestions((prev) => prev.filter((_, i) => i !== index));
    toast(
      (t) => (
        <span className="flex items-center gap-3 text-sm">
          Question {index + 1} deleted
          <button
            type="button"
            className="cursor-pointer font-semibold text-signal hover:underline"
            onClick={() => {
              setgeneratedQuestions((prev) => {
                const next = [...prev];
                next.splice(Math.min(index, next.length), 0, removed);
                return next;
              });
              toast.dismiss(t.id);
            }}
          >
            Undo
          </button>
        </span>
      ),
      { duration: 5000 }
    );
  };

  const addCustom = () => {
    if (items.length >= MAX_QUESTIONS) {
      return toast.error(`An interview can have at most ${MAX_QUESTIONS} questions`);
    }
    const id = newId();
    setgeneratedQuestions((prev) => [
      ...prev,
      {
        _id: id,
        question: "",
        type: formData.interviewTypes[0] || interviewTypes[0],
        rubric: "",
        source: "custom",
      },
    ]);
    setOpenRubric((o) => ({ ...o, [id]: true }));
    setFocusId(id);
  };

  const setProbe = (item: Item, slot: 0 | 1, value: string) => {
    const probes = [item.probes?.[0] || "", item.probes?.[1] || ""];
    probes[slot] = value;
    update(item._id, { probes });
  };

  const createInterview = async () => {
    setShowErrors(true);
    const { questions, error } = sanitizeQuestions(items);
    if (error) return toast.error(error);

    setcreating(true);
    try {
      const response = await authFetch("/api/create-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          duration: formData.duration,
          interviewTypes: formData.interviewTypes,
          otherSkills: formData.otherSkills,
          limitedApplications: formData.limitedApplicants,
          maxApplicants: Number(formData.maxApplicants || 0),
          questions,
        }),
      });

      const data = await response.json();
      if (data?.success && data?.savedInterview?.data) {
        toast.success("Interview saved successfully");
        setSavedInterview(data.savedInterview.data);
        refreshUser(); // credits just went down
        setCurrentStep(3);
      } else {
        toast.error(data.error || "Failed to create interview");
      }
    } catch (error) {
      toast.error("Failed to create interview");
      console.error("Error creating interview:", error);
    }
    setcreating(false);
  };

  const count = items.length;
  const credits = getInterviewCredits(count) || 1;
  const duration = Number(formData.duration) || 30;
  const perQuestion = count ? duration / count : 0;
  const tight = count > 0 && perQuestion < 2;
  const tierEdges = [5, 10, 20, 30];
  const tierMax = tierEdges.find((e) => count <= e) ?? MAX_QUESTIONS;
  const nextCredits = tierMax < MAX_QUESTIONS ? getInterviewCredits(tierMax + 1) : null;
  const withoutRubric = items.filter((q) => !q.rubric?.trim()).length;

  return (
    <div className="mx-auto grid max-w-[1140px] items-start gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
      <section className="flex min-w-0 flex-col gap-[18px]">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em]">Review your questions</h1>
          <p className="mt-1.5 text-[15px] leading-normal text-mute">
            Every candidate gets the same questions in this order. Edit the wording, then add a
            rubric so the AI scores answers against what you consider strong.
          </p>
        </div>

        <ol className="flex flex-col gap-2.5">
          {count === 0 && (
            <li className="panel-dashed px-4 py-8 text-center">
              <p className="text-sm font-medium">No questions yet</p>
              <p className="mt-1 text-sm text-mute">Add your first question to get started.</p>
            </li>
          )}

          {items.map((item, index) => {
            const id = item._id || String(index);
            const expanded = !!openRubric[id];
            const hasRubric = !!item.rubric?.trim();
            const tooShort = showErrors && (item.question || "").trim().length < 5;
            const nearLimit = (item.question || "").length > MAX_QUESTION_LENGTH * 0.8;
            const typeClass = TONE_CLASS[TYPE_TONE[item.type] || "neutral"];

            return (
              <li
                key={id}
                className={`panel transition-colors focus-within:border-line ${
                  tooShort ? "!border-bad/50" : ""
                }`}
              >
                <div className="flex gap-3.5 px-[18px] py-4">
                  <span
                    aria-hidden
                    className="num grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[7px] bg-raised text-xs text-soft"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <div className="min-w-0 flex-1">
                    <label className="sr-only" htmlFor={`q-${id}`}>
                      Question {index + 1}
                    </label>
                    <textarea
                      id={`q-${id}`}
                      autoFocus={focusId === id}
                      className="field-sizing-content -ml-2 min-h-[3rem] w-[calc(100%+0.5rem)] resize-none rounded-lg border border-transparent bg-transparent px-2 py-1 text-[15px] leading-[1.55] text-ink placeholder:text-dim hover:bg-raised/60 focus:border-signal focus:bg-[#0e1117] focus:outline-none focus:ring-[3px] focus:ring-signal/15"
                      maxLength={MAX_QUESTION_LENGTH}
                      value={item.question}
                      placeholder="Type the question the AI should ask out loud"
                      aria-invalid={tooShort}
                      onChange={(e) => update(item._id, { question: e.target.value })}
                    />
                    {tooShort && <p className="error-text !mt-0.5">Write the question before creating.</p>}
                    {nearLimit && (
                      <p className="num mt-1 text-right text-xs text-mute">
                        {(item.question || "").length}/{MAX_QUESTION_LENGTH}
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      <div className="relative">
                        <select
                          aria-label={`Type of question ${index + 1}`}
                          className={`tag ${typeClass} h-6 cursor-pointer appearance-none !pr-6 !normal-case focus-visible:outline-2`}
                          value={item.type}
                          onChange={(e) => update(item._id, { type: e.target.value })}
                        >
                          {interviewTypes.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                        <LuChevronDown className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-xs opacity-70" />
                      </div>

                      {item.source === "custom" && <span className="tag tag-neutral">Custom</span>}

                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setOpenRubric((o) => ({ ...o, [id]: !o[id] }))}
                        className={`tag cursor-pointer !normal-case ${
                          hasRubric ? "tag-ok" : "bg-raised !text-mute hover:!text-ink"
                        }`}
                      >
                        {hasRubric && <LuCheck className="text-xs" strokeWidth={3} />}
                        {hasRubric ? "Rubric added" : "Add rubric"}
                        <LuChevronDown
                          className={`text-xs transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </button>

                      <div className="ml-auto flex items-center">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Move question ${index + 1} up`}
                          title="Move up"
                          disabled={index === 0}
                          onClick={() => move(index, -1)}
                        >
                          <LuArrowUp className="text-[15px]" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Move question ${index + 1} down`}
                          title="Move down"
                          disabled={index === count - 1}
                          onClick={() => move(index, 1)}
                        >
                          <LuArrowDown className="text-[15px]" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={`Duplicate question ${index + 1}`}
                          title="Duplicate"
                          onClick={() => duplicate(index)}
                        >
                          <LuCopy className="text-[15px]" />
                        </button>
                        <button
                          type="button"
                          className="icon-btn hover:!bg-bad/10 hover:!text-bad"
                          aria-label={`Delete question ${index + 1}`}
                          title="Delete"
                          onClick={() => remove(index)}
                        >
                          <LuTrash2 className="text-[15px]" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {expanded && (
                  <div className="flex flex-col gap-3.5 rounded-b-xl border-t border-edge bg-[#0f1218] px-[18px] pb-[18px] pt-4 sm:pl-[58px]">
                    <div>
                      <label htmlFor={`r-${id}`} className="cap mb-2 block">
                        What a strong answer covers
                      </label>
                      <textarea
                        id={`r-${id}`}
                        className="field field-sizing-content !min-h-[4.5rem]"
                        maxLength={MAX_RUBRIC_LENGTH}
                        value={item.rubric || ""}
                        placeholder="e.g. Names a concrete project, explains their own contribution, and reflects on a trade-off."
                        onChange={(e) => update(item._id, { rubric: e.target.value })}
                      />
                      <p className="help">Used only for scoring. Candidates never see it.</p>
                    </div>

                    <div>
                      <p className="cap mb-2">
                        Follow-up probes{" "}
                        <span className="normal-case tracking-normal">(optional, up to 2)</span>
                      </p>
                      <div className="flex flex-col gap-2">
                        {[0, 1].map((slot) => (
                          <input
                            key={slot}
                            aria-label={`Follow-up probe ${slot + 1} for question ${index + 1}`}
                            className="field"
                            maxLength={MAX_PROBE_LENGTH}
                            value={item.probes?.[slot] || ""}
                            placeholder={
                              slot === 0
                                ? "Asked if the answer is thin, e.g. What was your exact role?"
                                : "Another angle, e.g. What would you do differently?"
                            }
                            onChange={(e) => setProbe(item, slot as 0 | 1, e.target.value)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <button
          type="button"
          onClick={addCustom}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line text-sm font-medium text-soft transition-colors hover:border-[#3a4150] hover:text-ink"
        >
          <LuPlus className="text-base" strokeWidth={2} />
          Add your own question
        </button>
      </section>

      <aside className="flex flex-col gap-3.5 lg:sticky lg:top-0">
        <div className="panel flex flex-col gap-3.5 p-5">
          <p className="cap">Summary</p>
          <Row label="Questions" value={String(count)} />
          <Row label="Duration" value={`${duration} min`} />
          <Row label="Time per question" value={count ? `~${perQuestion.toFixed(1)} min` : "—"} />
          <Row label="Without a rubric" value={String(withoutRubric)} />
          <div className="h-px bg-edge" />
          <div className="flex items-baseline justify-between text-sm">
            <span>Cost</span>
            <span className="num text-[22px] text-signal">
              {credits} credit{credits === 1 ? "" : "s"}
            </span>
          </div>
          <p className="text-xs leading-normal text-mute">
            {nextCredits
              ? `Up to ${tierMax} questions costs ${credits} credit${credits === 1 ? "" : "s"}. Adding a ${
                  tierMax + 1
                }${ordinal(tierMax + 1)} makes it ${nextCredits}.`
              : `${MAX_QUESTIONS} questions is the maximum.`}
          </p>

          <button
            disabled={creating || count === 0}
            onClick={createInterview}
            className="btn btn-lg w-full"
          >
            {creating ? (
              <>
                <Spinner /> Creating…
              </>
            ) : (
              `Create interview · ${credits} credit${credits === 1 ? "" : "s"}`
            )}
          </button>
          <button
            type="button"
            onClick={() => setCurrentStep(1)}
            disabled={creating}
            className="btn-secondary h-11 w-full"
          >
            Back to details
          </button>
        </div>

        {tight && (
          <div
            role="status"
            className="flex gap-2.5 rounded-xl border border-warn/35 bg-warn/[0.06] p-4"
          >
            <LuInfo className="mt-px shrink-0 text-lg text-warn" />
            <p className="text-xs leading-normal text-warn">
              That is under 2 minutes per question. Candidates will feel rushed, so consider fewer
              questions or a longer interview.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
};

const Row = ({ label, value }: { label: string; value: string }) => (
  <div className="flex items-baseline justify-between text-sm">
    <span className="text-mute">{label}</span>
    <span className="num">{value}</span>
  </div>
);

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
};

export default NewInterviewStep2;
