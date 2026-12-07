"use client";
import { useEffect, useState } from "react";
import Logo from "../../components/Logo";
import Spinner from "@/app/components/Spinner";
import { Skeleton } from "@/app/components/ui/Skeleton";
import { LuBan } from "react-icons/lu";
import moment from "moment";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { config } from "@/app/config/toast";

const Interview = () => {
  const [interviewData, setinterviewData] = useState<null | {
    [key: string]: any;
  }>(null);
  const [loading, setloading] = useState(true);
  const { interviewId } = useParams();
  const router = useRouter();
  const [userData, setuserData] = useState({
    username: "",
    email: "",
  });
  const [issues, setIssues] = useState<string[]>([]);
  const [validating, setvalidating] = useState(false);

  const fetchInterviewDetails = async (interviewId: string) => {
    setloading(true);
    try {
      const res = await fetch(
        `/api/get-interview?interviewId=${encodeURIComponent(interviewId)}`
      );
      const data = await res.json();
      if (data?.interview) {
        setinterviewData(data.interview);
        let issues = [];
        if (
          data.interview?.maxNumberOfApplicants &&
          data.sessionCount >= data.interview?.maxNumberOfApplicants
        ) {
          issues.push("Interview participant limit exceeded");
        }

        if (data.interview?.status !== "active") {
          issues.push("Interview is no longer active");
        }

        if (
          data.interview?.expiresAt &&
          new Date(data.interview.expiresAt).getTime() < Date.now()
        ) {
          issues.push("This interview has expired");
        }

        setIssues(issues);
      } else {
        toast.error("Failed to load interview information", config);
      }
    } catch (error) {
      // Optionally, handle error
      console.error("Error fetching interview details:", error);
      toast.error("Failed to load interview information", config);
    }
    setloading(false);
  };

  const joinInterview = async () => {
    if (!interviewData?.id || issues.length)
      return toast.error(
        "Unable to join interview, reload and try again",
        config
      );

    setvalidating(true);

    try {
      const response = await fetch("/api/validate-interview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          interviewId,
          userEmail: userData.email,
        }),
      });

      const responseData = await response.json();

      if (responseData.valid) {
        sessionStorage.setItem(
          "decruiter_interview_applicant",
          JSON.stringify(userData)
        );
        router.push(`/interview/${interviewData?.interviewId}/start`);
      } else {
        toast.error(
          responseData.reason ||
            responseData.error ||
            "An error ocurred while joining interview",
          config
        );
        setvalidating(false);
      }
    } catch (error) {
      console.log("Failed to join interview: ", error);
      toast.error("Failed to join interview", config);
      setvalidating(false);
    }
  };

  useEffect(() => {
    fetchInterviewDetails(interviewId as string);
  }, []);

  const steps = [
    "Enter your name and email to join.",
    "Allow microphone access. The interview is voice only, no camera.",
    "An AI interviewer asks the questions out loud. Answer as you would in a normal interview.",
    "The hiring team reviews the recording and transcript.",
  ];

  const skills: string[] = interviewData?.otherSkills || [];

  return (
    <main className="flex min-h-screen flex-col bg-app font-sans">
      <header className="flex h-16 items-center border-b border-hair px-5 md:px-10">
        <Logo />
      </header>

      <div className="flex flex-1 justify-center px-5 py-8 md:px-10 md:py-14">
        {loading ? (
          <div
            role="status"
            aria-label="Loading interview"
            className="grid w-full max-w-[1100px] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10"
          >
            <div className="space-y-6">
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-10 w-3/4" />
              <div className="space-y-2.5">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-11/12" />
                <Skeleton className="h-3.5 w-1/2" />
              </div>
              <Skeleton className="h-[74px] w-full rounded-[14px]" />
              <div className="flex gap-2">
                <Skeleton className="h-7 w-16 rounded-full" />
                <Skeleton className="h-7 w-20 rounded-full" />
                <Skeleton className="h-7 w-24 rounded-full" />
              </div>
            </div>
            <Skeleton className="h-[320px] w-full rounded-[14px]" />
            <span className="sr-only">Loading interview information</span>
          </div>
        ) : (
          <div className="grid w-full max-w-[1100px] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-10">
            <section className="flex flex-col gap-6 md:gap-[26px]">
              <div className="flex flex-col gap-3">
                <p className="cap text-signal">AI interview · join to apply</p>
                <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.025em] md:text-[40px]">
                  {interviewData?.title || "Interview"}
                </h1>
                {interviewData?.description && (
                  <p className="max-w-[600px] text-[15px] leading-relaxed text-mute md:text-base">
                    {interviewData.description}
                  </p>
                )}
              </div>

              <div className="panel grid grid-cols-3 divide-x divide-hair !rounded-[14px]">
                <div className="flex flex-col gap-1.5 p-3 md:px-[18px] md:py-4">
                  <span className="cap">Duration</span>
                  <b className="num text-[15px] font-medium text-white md:text-lg">
                    {interviewData?.duration} min
                  </b>
                </div>
                <div className="flex flex-col gap-1.5 p-3 md:px-[18px] md:py-4">
                  <span className="cap">Questions</span>
                  <b className="num text-[15px] font-medium text-white md:text-lg">
                    {interviewData?.numberOfQuestions}
                  </b>
                </div>
                <div className="flex flex-col gap-1.5 p-3 md:px-[18px] md:py-4">
                  <span className="cap">Open until</span>
                  <b className="num text-[15px] font-medium text-white md:text-lg">
                    {interviewData?.expiresAt
                      ? moment(interviewData.expiresAt).format("DD MMM YYYY")
                      : "—"}
                  </b>
                </div>
              </div>

              {skills.length > 0 && (
                <div className="flex flex-col gap-2.5">
                  <p className="cap">Skills covered</p>
                  <div className="flex flex-wrap gap-2">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex h-7 items-center rounded-full border border-line px-3 text-[13px] font-medium text-soft"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3.5 border-t border-hair pt-6">
                <p className="cap">How it works</p>
                {steps.map((step, i) => (
                  <div key={i} className="flex gap-3 text-sm leading-normal text-[#d3d6dd]">
                    <span className="num grid h-[22px] w-[22px] shrink-0 place-items-center rounded-md bg-raised text-[11px] text-signal">
                      {i + 1}
                    </span>
                    {step}
                  </div>
                ))}
              </div>
            </section>

            {!interviewData ? (
              <aside className="panel flex flex-col gap-3.5 !rounded-[14px] !border-bad/35 p-6">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-bad/12 text-bad">
                  <LuBan className="text-xl" />
                </span>
                <h2 className="text-xl font-semibold">This interview isn&apos;t available</h2>
                <p className="text-[13px] leading-normal text-mute">
                  We couldn&apos;t load this interview. Check the link or contact the person who
                  sent it to you.
                </p>
              </aside>
            ) : issues.length ? (
              <aside className="panel flex flex-col gap-3.5 !rounded-[14px] !border-bad/35 p-6 lg:sticky lg:top-6">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] bg-bad/12 text-bad">
                  <LuBan className="text-xl" />
                </span>
                <h2 className="text-xl font-semibold">This interview isn&apos;t available</h2>
                <ul className="flex flex-col gap-2 text-sm text-[#d3d6dd]">
                  {issues.map((iss) => (
                    <li key={iss} className="flex gap-2.5">
                      <span className="text-bad">&bull;</span>
                      {iss}
                    </li>
                  ))}
                </ul>
                <p className="text-[13px] leading-normal text-mute">
                  If you think this is a mistake, contact the person who sent you the link.
                </p>
              </aside>
            ) : (
              <form
                className="panel flex flex-col gap-[18px] !rounded-[14px] p-6 lg:sticky lg:top-6"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!userData.username || !userData.email || validating) return;
                  joinInterview();
                }}
              >
                <h2 className="text-xl font-semibold">Join the interview</h2>

                <div>
                  <label htmlFor="join-name" className="label">
                    Your name
                  </label>
                  <input
                    id="join-name"
                    value={userData.username}
                    onChange={(e) => setuserData({ ...userData, username: e.target.value })}
                    type="text"
                    autoComplete="name"
                    className="field !h-[46px] !text-[15px]"
                  />
                </div>

                <div>
                  <label htmlFor="join-email" className="label">
                    Email
                  </label>
                  <input
                    id="join-email"
                    value={userData.email}
                    onChange={(e) => setuserData({ ...userData, email: e.target.value })}
                    type="email"
                    autoComplete="email"
                    className="field !h-[46px] !text-[15px]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!userData.username || !userData.email || validating}
                  className="btn btn-lg"
                >
                  {validating ? (
                    <>
                      <Spinner /> Joining…
                    </>
                  ) : (
                    "Join"
                  )}
                </button>

                <p className="text-[13px] leading-normal text-mute">
                  You can take this interview once per email address. Find a quiet place before you
                  start.
                </p>
              </form>
            )}
          </div>
        )}
      </div>
    </main>
  );
};

export default Interview;
