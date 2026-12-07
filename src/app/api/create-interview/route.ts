import { supabaseAdmin } from "@/app/config/supabaseAdmin";
import { getInterviewCredits } from "@/app/helpers/general";
import { interviewTypes as allowedTypes } from "@/app/helpers/constants";
import { sanitizeQuestions } from "@/app/helpers/questions";
import { getRequestUser, unauthorized } from "@/app/helpers/server/auth";
import moment from "moment";
import { NextRequest, NextResponse } from "next/server";
import { v4 } from "uuid";

const ALLOWED_DURATIONS = [5, 15, 30, 45, 60, 90, 120];

export async function POST(req: NextRequest) {
  try {
    // Identity comes from the access token, never from the request body.
    const user = await getRequestUser(req);
    if (!user) return unauthorized();

    const {
      title,
      description,
      interviewTypes,
      duration,
      otherSkills,
      limitedApplications,
      maxApplicants,
      questions: rawQuestions,
    } = await req.json();

    if (
      !title ||
      !description ||
      !Array.isArray(interviewTypes) ||
      !interviewTypes.length ||
      !duration
    ) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const types = interviewTypes.filter((t: string) => allowedTypes.includes(t));
    const durationMinutes = Number(duration);
    if (!types.length || !ALLOWED_DURATIONS.includes(durationMinutes)) {
      return NextResponse.json({ error: "Invalid interview settings" }, { status: 400 });
    }

    const { questions, error: questionError } = sanitizeQuestions(rawQuestions);
    if (questionError) {
      return NextResponse.json({ error: questionError }, { status: 400 });
    }

    const cap = limitedApplications
      ? Math.min(1000, Math.max(1, Math.floor(Number(maxApplicants) || 0)))
      : 0;

    const { data: userData, error: userError } = await supabaseAdmin
      .from("users")
      .select("numOfCredits,totalUsedCredits")
      .eq("email", user.email)
      .single();

    if (userError || !userData) {
      return NextResponse.json({ error: "Unable to fetch user data" }, { status: 422 });
    }

    const interviewCreditCost = getInterviewCredits(questions.length) || 1;
    if ((userData.numOfCredits || 0) < interviewCreditCost) {
      return NextResponse.json(
        {
          error: `Insufficient credits to create interview. Interview cost ${interviewCreditCost} credit(s)`,
        },
        { status: 403 }
      );
    }

    const countType = (t: string) => questions.filter((q) => q.type === t).length;
    const interviewId = v4();

    const savedInterview = await supabaseAdmin
      .from("interviews")
      .insert({
        title: String(title).trim().slice(0, 200),
        description: String(description).trim().slice(0, 5000),
        interviewTypes: types,
        duration: durationMinutes,
        otherSkills: Array.isArray(otherSkills) ? otherSkills.slice(0, 30) : [],
        limitedApplicants: !!limitedApplications,
        maxNumberOfApplicants: cap,
        userSupabaseId: user.id,
        userEmail: user.email,
        questions,
        numberOfQuestions: questions.length,
        numberOfTechnicalQuestions: countType("Technical"),
        numberOfBehaviouralQuestions: countType("Behavioural"),
        numberOfManagerialQuestions: countType("Managerial"),
        numberOfExperienceQuestions: countType("Experience"),
        numberOfProblemSolvingQuestions: countType("Problem Solving"),
        status: "active",
        interviewId,
        expiresAt: moment().add(30, "days").toISOString(),
      })
      .select()
      .single();

    if (savedInterview.error) {
      return NextResponse.json({ error: savedInterview.error.message }, { status: 422 });
    }

    const updatedCredits = await supabaseAdmin
      .from("users")
      .update({
        numOfCredits: (userData.numOfCredits || 0) - interviewCreditCost,
        totalUsedCredits: (userData.totalUsedCredits || 0) + interviewCreditCost,
      })
      .eq("email", user.email)
      .select()
      .single();

    if (updatedCredits.error) {
      await supabaseAdmin.from("interviews").delete().eq("interviewId", interviewId);
      console.error("Error updating user credits:", updatedCredits.error);
      return NextResponse.json(
        { error: "Error occured while creating interview" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Interview created",
      savedInterview,
    });
  } catch (error) {
    console.error("Error creating interview:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
