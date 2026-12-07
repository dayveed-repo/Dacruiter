import Link from "next/link";
import Navbar from "./components/Navbar";

const dimensions = [
  { label: "Technical", short: "Technical", score: 6 },
  { label: "Communication", short: "Communication", score: 8 },
  { label: "Problem solving", short: "Problem solving", score: 7 },
  { label: "Experience", short: "Experience", score: 5 },
];

const steps = [
  {
    n: "01",
    title: "Describe the role",
    body: "Add the job title and description. The AI suggests skills and drafts questions. Edit them and add a rubric for each.",
  },
  {
    n: "02",
    title: "Share the link",
    body: "Candidates open it, enter their name and email, allow the microphone, and talk to the AI interviewer.",
  },
  {
    n: "03",
    title: "Review the results",
    body: "See scores per question with quotes, a written summary, the full transcript and the recording.",
  },
];

const features = [
  {
    title: "Same interview for everyone",
    body: "Fixed questions in a fixed order. The interviewer gives no hints or praise and asks at most two follow-ups.",
  },
  {
    title: "Your rubric, never shown",
    body: "Say what a strong answer covers. It guides scoring only. Candidates never see it.",
  },
  {
    title: "Quotes behind scores",
    body: "Each question gets a score, a reason, verified quotes and a confidence level.",
  },
  {
    title: "Advice, not a verdict",
    body: "Advance, needs review or decline is a suggestion. You make the decision.",
  },
  {
    title: "One attempt per email",
    body: "Candidates can't retake the interview, so comparisons stay fair.",
  },
  {
    title: "You control the link",
    body: "Cap the number of applicants or close the interview at any time. Links expire after 30 days.",
  },
];

const pricing = [
  { q: "1–5", credits: 1, cost: "$1.50" },
  { q: "6–10", credits: 2, cost: "$3.00" },
  { q: "11–20", credits: 3, cost: "$4.50" },
  { q: "21–30", credits: 4, cost: "$6.00" },
];

export default function Home() {
  return (
    <div className="min-h-screen w-full bg-canvas font-sans text-ink">
      <div className="mx-auto w-full max-w-[1440px] px-5 md:px-12 lg:px-[72px]">
        <Navbar />

        {/* Hero */}
        <section
          id="top"
          className="flex flex-col items-center gap-6 pb-14 pt-16 text-center md:pb-[72px] md:pt-24"
        >
          <span className="tag tag-active !normal-case !tracking-normal !font-sans !text-xs">
            AI voice interviews
          </span>
          <h1 className="max-w-[900px] text-[40px] font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl md:text-6xl lg:text-[68px] lg:leading-[1.02]">
            Interview every candidate. Read the evidence, then decide.
          </h1>
          <p className="max-w-[640px] text-base leading-relaxed text-mute md:text-xl md:leading-[1.6]">
            An AI interviewer asks your questions out loud, then scores each answer against your
            rubric with the candidate&apos;s own words as proof.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/auth/register" className="btn btn-lg">
              Start with 5 free credits
            </Link>
            <Link href="/#how" className="btn-secondary btn-lg">
              How it works
            </Link>
          </div>
        </section>

        {/* Sample result */}
        <section
          aria-label="Sample candidate result"
          className="panel mb-20 flex flex-col gap-5 p-5 md:mb-24 md:flex-row md:gap-4"
        >
          <div className="flex flex-1 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <b className="text-base">Amara Okafor</b>
              <span className="tag tag-warn">Needs review</span>
              <span className="num ml-auto text-[28px] text-white">
                6.4<span className="text-sm text-mute">/10</span>
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-4 text-[13px] md:grid-cols-4">
              {dimensions.map((d) => (
                <div key={d.label}>
                  <div className="flex justify-between">
                    <span className="text-mute">{d.label}</span>
                    <span className="num">{d.score}</span>
                  </div>
                  <div className="mt-1.5 h-[5px] rounded-[3px] bg-edge">
                    <div
                      className="h-[5px] rounded-[3px] bg-signal"
                      style={{ width: `${d.score * 10}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-2 border-t border-edge pt-4 md:border-l md:border-t-0 md:pl-4 md:pt-0">
            <div className="flex justify-between">
              <span className="num text-xs text-mute">Q2 · Technical</span>
              <span className="num text-signal">7/10</span>
            </div>
            <p className="text-sm font-semibold">How do you debug a bug you can&apos;t solve right away?</p>
            <p className="border-l-2 border-signal pl-2.5 text-sm leading-normal">
              “I reproduce it first, then add logs and narrow it down before I ask for help.”
            </p>
            <p className="text-xs text-mute">Confidence 80% · sample result</p>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mb-20 flex scroll-mt-6 flex-col gap-7 md:mb-24">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-signal">
            How it works
          </span>
          <h2 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
            Three steps, one link
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="panel flex flex-col gap-2.5 rounded-[14px] p-6">
                <span className="num text-signal">{s.n}</span>
                <h3 className="text-[19px] font-semibold">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-mute">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mb-20 flex scroll-mt-6 flex-col gap-7 md:mb-24">
          <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-signal">
            What you get
          </span>
          <h2 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
            Fair by design
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="panel rounded-[14px] p-[22px]">
                <h3 className="text-base font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-mute">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="mb-20 flex scroll-mt-6 flex-wrap gap-10 md:mb-24 md:gap-12">
          <div className="flex min-w-[260px] flex-1 basis-[380px] flex-col gap-3.5">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-signal">
              Pricing
            </span>
            <h2 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] md:text-[40px]">
              Pay per interview. No seats.
            </h2>
            <p className="text-base leading-relaxed text-mute">
              Credits cost $1.50 each. New accounts get 5 free credits. Buy 10 or more at a time.
            </p>
          </div>
          <div className="panel flex-1 basis-[420px] rounded-[14px] px-6 py-2">
            <div className="grid grid-cols-3 border-b border-edge py-3.5 text-[13px] text-mute">
              <span>Questions in interview</span>
              <span>Credits</span>
              <span>Cost</span>
            </div>
            {pricing.map((p, i) => (
              <div
                key={p.q}
                className={`num grid grid-cols-3 py-3.5 ${
                  i < pricing.length - 1 ? "border-b border-edge" : ""
                }`}
              >
                <span>{p.q}</span>
                <span>{p.credits}</span>
                <span>{p.cost}</span>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mb-14 flex flex-col items-start justify-between gap-6 rounded-[18px] border border-line bg-[radial-gradient(600px_200px_at_85%_50%,rgba(198,244,50,0.10),transparent)] p-8 md:flex-row md:items-center md:p-12">
          <div>
            <h2 className="text-[26px] font-bold tracking-[-0.03em] md:text-[34px]">
              Your first five interviews are free
            </h2>
            <p className="mt-2.5 text-base text-mute">
              Create an account and share your first link in minutes.
            </p>
          </div>
          <Link href="/auth/register" className="btn btn-lg shrink-0">
            Get started
          </Link>
        </section>

        <footer className="flex items-center justify-between border-t border-hair pb-10 pt-6 text-[13px] text-mute">
          <span>© 2026 Danq</span>
          <span className="flex gap-4">
            <Link href="/auth/login" className="hover:text-ink">
              Log in
            </Link>
            <Link href="/auth/register" className="hover:text-ink">
              Get started
            </Link>
          </span>
        </footer>
      </div>
    </div>
  );
}
