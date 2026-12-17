import { SITE } from "@/lib/site";

/**
 * Is the daily Supabase keep-alive still getting through?
 *
 * The cron runs once a day, so a gap over 36 hours means at least one run was
 * missed. Supabase pauses the free project after about 7 days without
 * activity, which leaves several days to notice and fix it.
 */
export const KEEP_ALIVE_LATE_AFTER_HOURS = 36;
export const SUPABASE_PAUSE_AFTER_DAYS = 7;

export type KeepAliveRow = { last_ping_at: string | null; tracking_since: string };

export type KeepAliveStatus =
  | { state: "untracked" } // migration 012 hasn't run
  | { state: "waiting"; since: Date } // tracking started, first ping not due yet
  | { state: "ok"; lastPingAt: Date }
  | { state: "late"; lastPingAt: Date | null; since: Date; days: number };

export function keepAliveStatus(row: KeepAliveRow | null, now: Date = new Date()): KeepAliveStatus {
  if (!row) return { state: "untracked" };
  const since = new Date(row.tracking_since);
  const lastPingAt = row.last_ping_at ? new Date(row.last_ping_at) : null;
  const hours = (now.getTime() - (lastPingAt ?? since).getTime()) / 3_600_000;
  if (hours <= KEEP_ALIVE_LATE_AFTER_HOURS) return lastPingAt ? { state: "ok", lastPingAt } : { state: "waiting", since };
  return { state: "late", lastPingAt, since, days: Math.floor(hours / 24) };
}

/** "Dec 17, 6:02 AM" in the business's time zone (the server runs in UTC). */
export function fmtPingTime(d: Date): string {
  return d.toLocaleString("en-US", { timeZone: SITE.timeZone, month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
