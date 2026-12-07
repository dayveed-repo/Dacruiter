import { createClient } from "@supabase/supabase-js";

// SERVER ONLY. Never import this from a "use client" file.
//
// Uses the service-role key so API routes can write rows that browser clients
// must not be able to touch (sessions, transcripts, scores). If the service
// key is not configured it falls back to the anon key so local development
// keeps working, but writes will then be subject to row-level security.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL as string;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!serviceKey && process.env.NODE_ENV === "production") {
  console.warn(
    "[supabaseAdmin] SUPABASE_SERVICE_ROLE_KEY is not set; falling back to the anon key."
  );
}

export const supabaseAdmin = createClient(
  url,
  (serviceKey || process.env.NEXT_PUBLIC_SUPABASE_KEY) as string,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
