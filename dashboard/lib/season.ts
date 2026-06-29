// Pure season helpers: monthly windows, season XP, and the per-day checks used
// by the settlement pass to decide penalties. No DB access here.

import { EventRow, Goal, Season, Task } from "./types";

// Local YYYY-MM-DD for a date.
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

// First day of the current month, as YYYY-MM-01 (matches seasons.month).
export function monthStartIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function endOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

// Days remaining in the current month (the season clock).
export function daysLeftInSeason(now = new Date()): number {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0); // last day of month
  return Math.max(0, end.getDate() - now.getDate());
}

// Season XP = carried-in floor + every event logged since the month began,
// floored at 0. created_at (ISO) compares lexicographically against month start.
export function seasonXp(events: EventRow[], season: Season): number {
  const sum = events
    .filter((e) => e.created_at >= season.month)
    .reduce((s, e) => s + (e.xp ?? 0), 0);
  return Math.max(0, (season.start_xp ?? 0) + sum);
}

// Were all metric-tied daily goals met on a given day? (Manual daily goals are
// informational and never trigger a penalty.) No daily metric goals → "met".
export function dayMetricGoalsMet(
  day: Date,
  goals: Goal[],
  events: EventRow[]
): boolean {
  const daily = goals.filter((g) => g.horizon === "daily" && g.metric);
  if (daily.length === 0) return true;
  const lo = startOfDay(day).getTime();
  const hi = endOfDay(day).getTime();
  return daily.every((g) => {
    const count = events.filter((e) => {
      if (e.type !== g.metric) return false;
      const t = new Date(e.created_at).getTime();
      return t >= lo && t <= hi;
    }).length;
    return count >= g.target;
  });
}

// Did any Critical (P1) task due on this day go unfinished by day's end?
// No P1 tasks due → not missed.
export function p1TasksMissed(day: Date, tasks: Task[]): boolean {
  const dayIso = isoDay(day);
  const due = tasks.filter((t) => t.priority === 1 && t.due_date === dayIso);
  if (due.length === 0) return false;
  const hi = endOfDay(day).getTime();
  return due.some(
    (t) =>
      !t.done ||
      (t.completed_at != null && new Date(t.completed_at).getTime() > hi)
  );
}
