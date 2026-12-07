import { NextRequest, NextResponse, after } from "next/server";
import { timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { callMetadata, ingestCall, normalizeVapiCall } from "@/app/helpers/server/sessions";
import { scoreSession } from "@/app/helpers/server/scoring";

export const maxDuration = 120;

function secretMatches(received: string | null) {
  const expected = process.env.VAPI_WEBHOOK_SECRET;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Vapi server events. Authenticated with the shared secret Vapi sends in the
 * `x-vapi-secret` header. This is the primary, tamper-proof source of the
 * transcript, call id and recording URL.
 */
export async function POST(req: NextRequest) {
  if (!secretMatches(req.headers.get("x-vapi-secret"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { message } = await req.json();
    const type = message?.type;
    const metadata = callMetadata(message);
    const sessionId = Number(metadata.sessionId);

    if (!sessionId || !metadata.sessionToken) {
      return NextResponse.json({ ok: true, ignored: "no session metadata" });
    }

    const { data: session } = await supabaseAdmin
      .from("interviewSessions")
      .select("id,interviewId,status,scoringStatus,sessionToken,vapiCallId")
      .eq("id", sessionId)
      .maybeSingle();

    if (!session || session.sessionToken !== metadata.sessionToken) {
      return NextResponse.json({ ok: true, ignored: "unknown session" });
    }

    if (type === "status-update" && message.status === "in-progress") {
      if (!session.vapiCallId && message.call?.id) {
        await supabaseAdmin
          .from("interviewSessions")
          .update({ vapiCallId: String(message.call.id) })
          .eq("id", session.id)
          .is("vapiCallId", null);
      }
      return NextResponse.json({ ok: true });
    }

    if (type === "end-of-call-report") {
      const ingested = await ingestCall(session, normalizeVapiCall(message));
      if (!ingested) {
        // Non-2xx makes Vapi retry the delivery.
        return NextResponse.json({ error: "Failed to store call" }, { status: 500 });
      }
      after(() => scoreSession(session.id));
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("vapi webhook error", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
