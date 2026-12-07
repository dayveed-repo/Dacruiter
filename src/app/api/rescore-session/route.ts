import { NextRequest, NextResponse, after } from "next/server";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { getRequestUser, unauthorized } from "@/app/helpers/server/auth";
import { scoreSession } from "@/app/helpers/server/scoring";
import { rateLimit, tooManyRequests } from "@/app/helpers/server/rateLimit";

export const maxDuration = 120;

// Lets the interview owner re-run scoring for a session that failed.
export async function POST(req: NextRequest) {
  const user = await getRequestUser(req);
  if (!user) return unauthorized();

  const limited = rateLimit(`rescore:${user.id}`, 10, 10 * 60_000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSeconds);

  const { sessionId } = await req.json().catch(() => ({}));
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
  }

  const { data: session } = await supabaseAdmin
    .from("interviewSessions")
    .select("id,interviewId,scoringStatus")
    .eq("id", sessionId)
    .maybeSingle();

  if (!session) return NextResponse.json({ error: "Session not found" }, { status: 404 });

  const { data: interview } = await supabaseAdmin
    .from("interviews")
    .select("userSupabaseId")
    .eq("interviewId", session.interviewId)
    .maybeSingle();

  if (!interview || interview.userSupabaseId !== user.id) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  if (!["failed", "pending"].includes(session.scoringStatus)) {
    return NextResponse.json(
      { error: "This session cannot be re-scored right now" },
      { status: 409 }
    );
  }

  await supabaseAdmin
    .from("interviewSessions")
    .update({ scoringStatus: "pending", scoringAttempts: 0, scoringError: null })
    .eq("id", session.id);

  after(() => scoreSession(session.id));
  return NextResponse.json({ success: true });
}
