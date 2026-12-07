import { NextRequest, NextResponse } from "next/server";
import { checkEligibility, EMAIL_RE } from "@/app/helpers/server/sessions";
import { clientIp, rateLimit, tooManyRequests } from "@/app/helpers/server/rateLimit";

// Read-only pre-check used by the join page. start-session re-checks
// everything authoritatively, so this exists purely for early feedback.
export async function POST(req: NextRequest) {
  try {
    const limited = rateLimit(`validate:${clientIp(req)}`, 30, 10 * 60_000);
    if (!limited.ok) return tooManyRequests(limited.retryAfterSeconds);

    const { interviewId, userEmail } = await req.json();
    const email = String(userEmail || "").trim().toLowerCase();

    if (!interviewId || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { valid: false, reason: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const result = await checkEligibility(String(interviewId), email);
    if (!result.ok) {
      return NextResponse.json(
        { valid: false, reason: result.reason, error: result.reason },
        { status: result.status }
      );
    }

    return NextResponse.json({ valid: true });
  } catch (error) {
    console.error("validate-interview error", error);
    return NextResponse.json({ valid: false, reason: "Internal server error." }, { status: 500 });
  }
}
