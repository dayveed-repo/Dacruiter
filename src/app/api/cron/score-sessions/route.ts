import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { fetchVapiCall, ingestCall } from "@/app/helpers/server/sessions";
import { MAX_SCORING_ATTEMPTS, scoreSession } from "@/app/helpers/server/scoring";

export const maxDuration = 300;

const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();

/**
 * Backstop for the real-time paths (webhook + finalize). Each run:
 *  1. returns scoring jobs stuck in "processing" to the queue,
 *  2. completes in-progress sessions whose call has ended but was never reported,
 *  3. marks sessions that never connected as abandoned,
 *  4. scores a few pending / failed sessions.
 * Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const summary = { requeued: 0, recovered: 0, abandoned: 0, scored: 0, failed: 0 };

  const requeued = await supabaseAdmin
    .from("interviewSessions")
    .update({ scoringStatus: "pending" })
    .eq("scoringStatus", "processing")
    .lt("scoringStartedAt", minutesAgo(10))
    .select("id");
  summary.requeued = requeued.data?.length || 0;

  const { data: open } = await supabaseAdmin
    .from("interviewSessions")
    .select("id,interviewId,scoringStatus,vapiCallId,created_at")
    .eq("status", "in_progress")
    .limit(30);

  for (const s of open || []) {
    if (s.vapiCallId) {
      const call = await fetchVapiCall(s.vapiCallId);
      if (call?.ended && String(call.metadata?.sessionId) === String(s.id)) {
        if (await ingestCall(s, call)) summary.recovered++;
      }
    } else if (s.created_at && s.created_at < minutesAgo(30)) {
      await supabaseAdmin
        .from("interviewSessions")
        .update({
          status: "abandoned",
          scoringStatus: "skipped",
          scoringError: "The call never connected.",
        })
        .eq("id", s.id)
        .eq("status", "in_progress");
      summary.abandoned++;
    }
  }

  const { data: queue } = await supabaseAdmin
    .from("interviewSessions")
    .select("id")
    .in("scoringStatus", ["pending", "failed"])
    .lt("scoringAttempts", MAX_SCORING_ATTEMPTS)
    .order("id", { ascending: true })
    .limit(5);

  for (const s of queue || []) {
    const result = await scoreSession(s.id);
    if (result.status === "completed") summary.scored++;
    else if (result.status === "failed") summary.failed++;
  }

  return NextResponse.json(summary);
}
