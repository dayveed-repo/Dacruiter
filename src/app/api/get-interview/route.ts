import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { getRequestUser } from "@/app/helpers/server/auth";

// GET /api/get-interview?interviewId=INTERVIEW_ID
//
// Candidates get a public view (no questions, rubrics or recruiter details).
// The owning recruiter, identified by their access token, gets the full row.
const PUBLIC_FIELDS = [
  "id",
  "interviewId",
  "title",
  "description",
  "duration",
  "numberOfQuestions",
  "interviewTypes",
  "otherSkills",
  "status",
  "expiresAt",
  "limitedApplicants",
  "maxNumberOfApplicants",
];

export async function GET(req: NextRequest) {
  const id = new URL(req.url).searchParams.get("interviewId");

  try {
    if (!id) {
      return NextResponse.json({ error: "Interview ID is required." }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("interviews")
      .select("*")
      .eq("interviewId", id)
      .maybeSingle();

    if (error) {
      console.error("get-interview error", error);
      return NextResponse.json({ error: "Failed to fetch interview." }, { status: 400 });
    }
    if (!data) {
      return NextResponse.json({ error: "Interview not found." }, { status: 404 });
    }

    const { count } = await supabaseAdmin
      .from("interviewSessions")
      .select("id", { count: "exact", head: true })
      .eq("interviewId", id)
      .neq("status", "abandoned");

    const user = await getRequestUser(req);
    const isOwner = !!user && user.id === data.userSupabaseId;

    const interview = isOwner
      ? data
      : Object.fromEntries(PUBLIC_FIELDS.map((k) => [k, data[k]]));

    return NextResponse.json(
      { success: true, interview, sessionCount: count || 0, isOwner },
      { status: 200 }
    );
  } catch (error) {
    console.error("get-interview error", error);
    return NextResponse.json({ error: "An unexpected error occurred." }, { status: 500 });
  }
}
