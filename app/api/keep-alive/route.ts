import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Keeps the free Supabase project awake.
 *
 * Supabase pauses a free project after about a week without activity. Vercel
 * calls this route once a day (see `crons` in vercel.json). It stamps
 * keep_alive.last_ping_at (migration 012) with the service role, which is
 * both the activity Supabase needs and what the dashboard reads to warn when
 * the pings stop. It replaces the GitHub Actions ping, which GitHub switches
 * off after 60 days without a commit.
 *
 * If the stamp can't be written (migration 012 not run, no service-role key)
 * it falls back to a one-row read, so the project still stays awake.
 *
 * When CRON_SECRET is set in Vercel, Vercel sends it as a Bearer token and
 * anyone else gets a 401. Without it the route stays open, which is harmless:
 * the worst a stranger can do is record an extra ping.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const at = new Date().toISOString();
  let recordError = "No service-role key";

  const admin = createAdminClient();
  if (admin) {
    try {
      const { error } = await admin.from("keep_alive").upsert({ id: 1, last_ping_at: at });
      if (!error) return NextResponse.json({ ok: true, recorded: true, at });
      recordError = error.message;
    } catch (e) {
      recordError = e instanceof Error ? e.message : "Supabase unreachable";
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return NextResponse.json({ error: "Supabase is not configured" }, { status: 503 });

  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const { error } = await supabase.from("clients").select("id").limit(1);
    // A failed ping returns 503 so it shows up as an error in Vercel's cron logs.
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 503 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "Supabase unreachable" }, { status: 503 });
  }
  return NextResponse.json({ ok: true, recorded: false, recordError, at });
}
