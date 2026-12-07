import { NextRequest, NextResponse } from "next/server";

// Sliding-window limiter held in process memory.
//
// Good enough to stop a single client hammering an LLM route, but each
// serverless instance has its own counters, so a determined attacker can
// spread across instances. For a hard guarantee swap `rateLimit` for a shared
// store (Upstash Redis or a Supabase table) - callers will not need to change.
const buckets = new Map<string, number[]>();
let lastSweep = 0;

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): { ok: boolean; retryAfterSeconds: number } {
  const now = Date.now();

  if (now - lastSweep > 60_000) {
    lastSweep = now;
    for (const [k, hits] of buckets) {
      if (!hits.length || now - hits[hits.length - 1] > windowMs * 2) {
        buckets.delete(k);
      }
    }
  }

  const hits = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000)),
    };
  }

  hits.push(now);
  buckets.set(key, hits);
  return { ok: true, retryAfterSeconds: 0 };
}

export function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

export const tooManyRequests = (retryAfterSeconds: number) =>
  NextResponse.json(
    { error: "Too many requests. Please try again shortly." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds) } }
  );
