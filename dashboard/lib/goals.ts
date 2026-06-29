// Pure functions: given a goal and the event log, derive its progress. Mirrors
// the no-DB style of lib/rank.ts so the math stays easy to reason about.

import { EventRow, Goal, Horizon } from "./types";

// Local-day key (YYYY-MM-DD) so windows match the user's clock, not UTC.
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

// Inclusive start of the current period for a horizon (local time).
function periodStart(horizon: Horizon, now: Date): Date {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()); // midnight today
  if (horizon === "daily") return d;
  if (horizon === "monthly") return new Date(now.getFullYear(), now.getMonth(), 1);
  // weekly: start of the current week, Monday-based.
  const dow = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
  d.setDate(d.getDate() - dow);
  return d;
}

export interface GoalState {
  current: number;
  target: number;
  pct: number; // 0-100
  met: boolean;
}

// metric-tied goals count matching events within the horizon window; manual
// goals fall back to the stored progress / done flag.
export function goalProgress(
  goal: Goal,
  events: EventRow[],
  now = new Date()
): GoalState {
  const target = goal.target || 1;
  let current: number;

  if (goal.metric) {
    const since = periodStart(goal.horizon, now).getTime();
    current = events.filter(
      (e) => e.type === goal.metric && new Date(e.created_at).getTime() >= since
    ).length;
  } else {
    current = goal.progress;
  }

  const met = goal.done || current >= target;
  const pct = Math.min(100, Math.round((current / target) * 100));
  return { current, target, pct, met };
}

// Convenience used by the home page header label.
export function goalsByHorizon(goals: Goal[], horizon: Horizon): Goal[] {
  return goals.filter((g) => g.horizon === horizon);
}

export const HORIZONS: Horizon[] = ["daily", "weekly", "monthly"];

export const HORIZON_LABEL: Record<Horizon, string> = {
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
};

// Today's key — handy for callers that want to scope manual updates to "today".
export function today(now = new Date()): string {
  return dayKey(now);
}
