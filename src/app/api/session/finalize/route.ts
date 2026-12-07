import { NextRequest, NextResponse, after } from "next/server";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { fetchVapiCall, ingestCall } from "@/app/helpers/server/sessions";
import { scoreSession } from "@/app/helpers/server/scoring";
import { clientIp, rateLimit, tooManyRequests } from "@/app/helpers/server/rateLimit";

// Scoring runs after the response is sent; give it room on serverless hosts.
export const maxDuration = 120;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Called by the browser when the call ends. It only carries the secret
 * session token and the call id: the transcript is fetched from Vapi by the
 * server, never accepted from the client. Returns immediately; scoring is
 * queued. Idempotent, and the Vapi webhook / retry cron are backstops.
 */
export async function POST(req: NextRequest) {
  try {
    const limited = rateLimit(`finalize:${clientIp(req)}`, 30, 10 * 60_000);
    if (!limited.ok) return tooManyRequests(limited.retryAfterSeconds);

    // sendBeacon posts text/plain, so parse leniently.
    const body = JSON.parse((await req.text()) || "{}");
    const sessionToken = String(body?.sessionToken || "");
    const callId = body?.callId ? String(body.callId).slice(0, 100) : "";

    if (!UUID_RE.test(sessionToken)) {
      return NextResponse.json({ error: "Invalid session" }, { status: 400 });
    }

    const { data: session } = await supabaseAdmin
      .from("interviewSessions")
      .select("id,interviewId,status,scoringStatus,vapiCallId")
      .eq("sessionToken", sessionToken)
      .maybeSingle();

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }
    if (session.status !== "in_progress") {
      return NextResponse.json({ success: true, status: session.status });
    }

    if (!session.vapiCallId && callId) {
      await supabaseAdmin
        .from("interviewSessions")
        .update({ vapiCallId: callId })
        .eq("id", session.id)
        .is("vapiCallId", null);
    }

    const effectiveCallId = session.vapiCallId || callId;
    const call = effectiveCallId ? await fetchVapiCall(effectiveCallId) : null;

    // Trust anchor: the call must belong to our Vapi account (we fetched it
    // with our private key) AND carry this session's id in its metadata.
    if (!call || String(call.metadata?.sessionId) !== String(session.id)) {
      // Not ready (artifact still being produced) or no private key configured.
      // The webhook or the retry cron will complete the session.
      return NextResponse.json({ success: true, status: "pending" });
    }

    if (!call.ended) {
      return NextResponse.json({ success: true, status: "pending" });
    }

    const ingested = await ingestCall(session, call);
    if (ingested) after(() => scoreSession(session.id));

    return NextResponse.json({ success: true, status: ingested ? "ended" : "pending" });
  } catch (error) {
    console.error("finalize error", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
