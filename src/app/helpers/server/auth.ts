import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/app/config/supabaseAdmin";

export type RequestUser = { id: string; email: string };

/**
 * Resolves the signed-in recruiter from an `Authorization: Bearer <access
 * token>` header. The browser Supabase client keeps its session in
 * localStorage (not cookies), so the token is sent explicitly by `authFetch`.
 */
export async function getRequestUser(
  req: NextRequest
): Promise<RequestUser | null> {
  const header = req.headers.get("authorization") || "";
  const token = header.toLowerCase().startsWith("bearer ")
    ? header.slice(7).trim()
    : "";
  if (!token) return null;

  const { data, error } = await supabaseAdmin.auth.getUser(token);
  if (error || !data?.user?.id || !data.user.email) return null;
  return { id: data.user.id, email: data.user.email };
}

export const unauthorized = () =>
  NextResponse.json({ error: "Please sign in to continue" }, { status: 401 });
