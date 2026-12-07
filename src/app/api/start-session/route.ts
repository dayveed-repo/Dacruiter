import { NextRequest, NextResponse } from "next/server";
import { startSession } from "@/app/helpers/server/sessions";
import { clientIp, rateLimit, tooManyRequests } from "@/app/helpers/server/rateLimit";

// Creates the interviewSessions row (status in_progress) and returns the
// server-built Vapi config plus a secret session token.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const interviewId = String(body?.interviewId || "");
    const username = String(body?.username || "");
    const email = String(body?.email || "");

    if (!interviewId) {
      return NextResponse.json({ error: "Interview ID is required." }, { status: 400 });
    }

    const ip = rateLimit(`start:ip:${clientIp(req)}`, 10, 10 * 60_000);
    if (!ip.ok) return tooManyRequests(ip.retryAfterSeconds);
    const perEmail = rateLimit(`start:email:${email.toLowerCase()}`, 5, 60 * 60_000);
    if (!perEmail.ok) return tooManyRequests(perEmail.retryAfterSeconds);

    const result = await startSession({ interviewId, username, email });
    if (!result.ok) {
      return NextResponse.json({ error: result.reason }, { status: result.status });
    }

    return NextResponse.json(
      {
        success: true,
        sessionToken: result.sessionToken,
        assistant: result.assistant,
        assistantOverrides: result.assistantOverrides,
        durationSeconds: result.durationSeconds,
        maxDurationSeconds: result.maxDurationSeconds,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("start-session error", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
