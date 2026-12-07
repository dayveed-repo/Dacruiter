import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { getRequestUser, unauthorized } from "@/app/helpers/server/auth";

// Explicit columns: never return sessionToken to anyone.
const COLUMNS =
  "id,username,userEmail,created_at,startTime,endTime,averageRating,isRecommended,feedback," +
  "status,scoringStatus,scoringError,recommendation,recordingUrl,endedReason";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("interviewId");
  const skip = Math.max(0, Number(searchParams.get("skip") || 0));
  const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit") || 20)));

  try {
    const user = await getRequestUser(req);
    if (!user) return unauthorized();

    if (!id) {
      return NextResponse.json({ error: "Interview ID is required." }, { status: 400 });
    }

    const { data: interview } = await supabaseAdmin
      .from("interviews")
      .select("userSupabaseId")
      .eq("interviewId", id)
      .maybeSingle();

    if (!interview) {
      return NextResponse.json({ error: "Interview not found." }, { status: 404 });
    }
    if (interview.userSupabaseId !== user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // A single candidate, for the result page. Same ownership check as the list.
    const sessionId = searchParams.get("sessionId");

    let query = supabaseAdmin
      .from("interviewSessions")
      .select(COLUMNS, { count: "exact" })
      .eq("interviewId", id)
      .neq("status", "abandoned");

    if (sessionId) {
      query = query.eq("id", sessionId);
    }

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(skip, skip + limit - 1);

    if (error) {
      console.error("get-candidates error", error);
      return NextResponse.json({ error: "Failed to fetch candidates." }, { status: 400 });
    }

    return NextResponse.json(
      { success: true, candidates: data, totalCount: count },
      { status: 200 }
    );
  } catch (error) {
    console.error("get-candidates error", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
