"use client";
import CandidateList from "@/app/components/candidates/CandidateList";
import { LinkActions } from "@/app/components/interview/InterviewLink";
import Modal from "@/app/components/Modal";
import Spinner from "@/app/components/Spinner";
import { Crumbs, HeaderSlot } from "@/app/components/shell/ShellContext";
import { InterviewStatusTag, TypeTag } from "@/app/components/ui/Tag";
import { Skeleton } from "@/app/components/ui/Skeleton";
import { closeInterview } from "@/app/helpers/interview";
import { authFetch } from "@/app/helpers/authFetch";
import moment from "moment";
import { useParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { LuCopy } from "react-icons/lu";

const PAGE_SIZE = 12;

const Kv = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-1.5">
    <span className="cap">{label}</span>
    <b className="num text-[15px] font-medium text-white">{value}</b>
  </div>
);

const ManageInterview = () => {
  const { interviewId } = useParams();
  const id = interviewId as string;
  const [interviewData, setinterviewData] = useState<null | { [key: string]: any }>(null);
  const [loading, setloading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [candidates, setcandidates] = useState<any[]>([]);
  const [totalCandidates, setTotalCandidates] = useState(0);
  const [loadingCandidates, setLoadingCandidates] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [showConfirmCloseModal, setshowConfirmCloseModal] = useState(false);
  const [closingInterview, setclosingInterview] = useState(false);

  const interviewUrl = `${process.env.NEXT_PUBLIC_WEB_URL}/interview/${id}`;

  const fetchInterviewDetails = async () => {
    setloading(true);
    setFailed(false);
    try {
      const res = await authFetch(`/api/get-interview?interviewId=${encodeURIComponent(id)}`);
      const data = await res.json();
      if (data?.interview) {
        setinterviewData(data.interview);
      } else {
        setFailed(true);
        toast.error("Failed to load interview information");
      }
    } catch (error) {
      console.error("Error fetching interview details:", error);
      setFailed(true);
      toast.error("Failed to load interview information");
    }
    setloading(false);
  };

  const fetchCandidates = async (loadMore = false) => {
    loadMore ? setLoadingMore(true) : setLoadingCandidates(true);
    try {
      const skip = loadMore ? candidates.length : 0;
      const res = await authFetch(
        `/api/get-candidates?interviewId=${encodeURIComponent(id)}&skip=${skip}&limit=${PAGE_SIZE}`
      );
      const data = await res.json();
      if (data?.candidates) {
        setcandidates((prev) => (loadMore ? [...prev, ...data.candidates] : data.candidates));
        setTotalCandidates(data?.totalCount || 0);
      } else {
        toast.error("Failed to fetch candidates");
      }
    } catch (error) {
      console.error("Error fetching interview candidates:", error);
      toast.error("Failed to fetch candidates");
    }
    setLoadingCandidates(false);
    setLoadingMore(false);
  };

  const closeUserInterview = async () => {
    setclosingInterview(true);
    try {
      const res = await closeInterview(id, true, interviewData?.userEmail || "");

      if (res?.success) {
        toast.success("Interview closed successfully");
        setinterviewData((prev) =>
          prev ? { ...prev, status: "closed", closedAt: new Date() } : prev
        );
        setshowConfirmCloseModal(false);
      } else {
        toast.error(res?.error || "Failed to close interview");
      }
    } catch (error) {
      console.error("Error closing interview:", error);
      toast.error("Failed to close interview");
    }
    setclosingInterview(false);
  };

  useEffect(() => {
    fetchInterviewDetails();
    fetchCandidates();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(interviewUrl);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  const isActive = interviewData?.status === "active";
  const isClosed = interviewData?.status === "closed";
  const questions: { question: string; type: string; rubric?: string }[] =
    interviewData?.questions || [];

  return (
    <div className="mx-auto flex max-w-[1180px] flex-col gap-6">
      <HeaderSlot>
        <Crumbs items={["My interviews", interviewData?.title || "Interview"]} />
      </HeaderSlot>

      {loading ? (
        <div className="space-y-6" role="status" aria-label="Loading interview">
          <div className="space-y-3">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-9 w-80" />
            <Skeleton className="h-4 w-full max-w-2xl" />
          </div>
          <Skeleton className="h-[170px] w-full rounded-xl" />
        </div>
      ) : failed || !interviewData ? (
        <div className="panel-dashed flex flex-col items-start gap-3 p-6">
          <p className="text-sm font-semibold">Couldn&apos;t load this interview</p>
          <p className="text-[13px] text-mute">
            It may not exist, or it belongs to another account.
          </p>
          <button onClick={fetchInterviewDetails} className="btn-secondary">
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex max-w-[720px] flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <InterviewStatusTag status={interviewData.status} />
                <span className="num text-xs text-mute">
                  Created {moment(interviewData.createdAt).format("DD MMM YYYY")} · Expires{" "}
                  {moment(interviewData.expiresAt).format("DD MMM YYYY")}
                </span>
              </div>
              <h1 className="text-[30px] font-bold leading-tight tracking-[-0.02em]">
                {interviewData.title}
              </h1>
              <p className="text-[15px] leading-relaxed text-mute">{interviewData.description}</p>
            </div>

            {isActive ? (
              <button onClick={() => setshowConfirmCloseModal(true)} className="btn-danger">
                Close interview
              </button>
            ) : isClosed ? (
              <p className="num text-xs text-mute">
                Closed: {moment(interviewData.closedAt).format("DD MMM YYYY")}
              </p>
            ) : null}
          </div>

          <section className="panel flex flex-col gap-5 px-[22px] py-5">
            <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-5">
              <Kv label="Duration" value={`${interviewData.duration} min`} />
              <Kv label="Questions" value={String(interviewData.numberOfQuestions)} />
              {interviewData.limitedApplicants ? (
                <Kv label="Max applicants" value={String(interviewData.maxNumberOfApplicants)} />
              ) : null}
              <Kv label="Created" value={moment(interviewData.createdAt).format("DD MMM YYYY")} />
              <Kv label="Expires" value={moment(interviewData.expiresAt).format("DD MMM YYYY")} />
            </div>

            <div className="flex flex-col gap-2">
              <span className="cap">Interview link</span>
              <LinkActions title={interviewData.title} interviewId={id} size="sm" />
            </div>

            {(interviewData.interviewTypes?.length > 0 || interviewData.otherSkills?.length > 0) && (
              <div className="flex flex-wrap gap-x-7 gap-y-3 border-t border-edge pt-4">
                {interviewData.interviewTypes?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="cap">Interview types</span>
                    {interviewData.interviewTypes.map((t: string) => (
                      <span key={t} className="chip chip-sm !cursor-default">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
                {interviewData.otherSkills?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="cap">Skills</span>
                    {interviewData.otherSkills.map((s: string) => (
                      <span key={s} className="chip chip-sm !cursor-default">
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </>
      )}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="panel overflow-hidden">
          <div className="flex items-baseline justify-between px-5 py-[18px]">
            <h2 className="text-base font-semibold">
              Candidates{" "}
              {!loadingCandidates && (
                <span className="num font-normal text-mute">{totalCandidates}</span>
              )}
            </h2>
            <span className="num text-xs text-mute">Newest first</span>
          </div>

          {!loadingCandidates && candidates.length === 0 ? (
            <div className="px-5 pb-5">
              <div className="panel-dashed flex flex-col items-start gap-2 p-[22px]">
                <p className="text-sm font-semibold">No one has taken this interview yet</p>
                <p className="text-[13px] text-mute">
                  Share the link to start receiving candidates.
                </p>
                {isActive && (
                  <button onClick={copyLink} className="btn-ghost mt-1.5">
                    <LuCopy className="text-sm" />
                    Copy link
                  </button>
                )}
              </div>
            </div>
          ) : (
            <CandidateList
              candidates={candidates}
              interviewId={id}
              loading={loadingCandidates}
              onChanged={() => fetchCandidates()}
            />
          )}

          {!loadingCandidates && candidates.length < totalCandidates && (
            <div className="flex justify-center border-t border-hair p-3.5">
              <button
                onClick={() => fetchCandidates(true)}
                disabled={loadingMore}
                className="btn-secondary h-9"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </section>

        <section className="panel flex flex-col px-5 py-[18px]">
          <h2 className="mb-2.5 text-base font-semibold">Questions</h2>
          {loading ? (
            <div role="status" aria-label="Loading questions" className="space-y-4 pt-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-[22px] w-20" />
                </div>
              ))}
            </div>
          ) : (
            <ol className="flex flex-col">
              {questions.map((item, index) => (
                <li key={index} className="flex gap-3 border-t border-hair py-3">
                  <span className="num pt-0.5 text-xs text-mute">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex min-w-0 flex-col gap-2">
                    <p className="text-sm leading-normal">{item?.question}</p>
                    <div>
                      <TypeTag type={item?.type} />
                    </div>
                    {item?.rubric && (
                      <p className="text-xs leading-normal text-mute">
                        <span className="cap mr-1.5 !text-[10px]">Rubric</span>
                        {item.rubric}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <Modal
        open={showConfirmCloseModal}
        title="Close this interview?"
        onClose={() => !closingInterview && setshowConfirmCloseModal(false)}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-relaxed text-mute">
            This can&apos;t be undone. New candidates will no longer be able to apply. Existing
            results stay available.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn-ghost !h-10"
              onClick={() => setshowConfirmCloseModal(false)}
              disabled={closingInterview}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={closeUserInterview}
              disabled={closingInterview}
              className="btn-danger-solid"
            >
              {closingInterview ? (
                <>
                  <Spinner /> Closing…
                </>
              ) : (
                "Close interview"
              )}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ManageInterview;
