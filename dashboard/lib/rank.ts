// Pure functions: given the event log, derive XP, rank, streak, and the
// conversion funnel. No DB access here so the math stays easy to reason about.

import { EventRow, EventType, Stage, XP } from "./types";

// ---- Rank ladder ----------------------------------------------------------
// Three named ranks. Each spans SUB_TIERS sub-tiers of SUB_TIER_XP each, so a
// named rank is RANK_XP wide. Commander is the prestige rank: it keeps climbing
// past V forever (Commander VI, VII, …) — that's the "highest score" chase.
export const SUB_TIER_XP = 100; // XP per sub-tier (I, II, III, …)
export const SUB_TIERS = 5; // I..V within a named rank
export const RANK_XP = SUB_TIER_XP * SUB_TIERS; // 500 XP per named rank

export interface Rank {
  key: string; // recruit | operator | commander
  title: string;
  min: number; // season XP to enter this rank
  icon: string; // badge logo
  prestige?: boolean; // true = climbs by stars forever
}

export const RANKS: Rank[] = [
  { key: "recruit", title: "Recruit", min: 0, icon: "🔰" },
  { key: "operator", title: "Operator", min: RANK_XP, icon: "🎖️" },
  { key: "commander", title: "Commander", min: RANK_XP * 2, icon: "👑", prestige: true },
];

export function totalXp(events: EventRow[]): number {
  return events.reduce((sum, e) => sum + (e.xp ?? 0), 0);
}

const ROMAN: [number, string][] = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"],
  [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

export function toRoman(n: number): string {
  if (n <= 0) return "";
  let out = "";
  let rem = n;
  for (const [v, s] of ROMAN) {
    while (rem >= v) {
      out += s;
      rem -= v;
    }
  }
  return out;
}

export interface RankProgress {
  rank: Rank;
  subTier: number; // 1-based; Commander can exceed SUB_TIERS
  roman: string; // "III"
  label: string; // "Operator III"
  icon: string;
  xp: number; // season XP (floored at 0)
  intoTier: number; // XP into the current sub-tier (0..SUB_TIER_XP)
  tierSpan: number; // = SUB_TIER_XP
  pct: number; // 0-100 progress within the current sub-tier
  prestige: boolean; // true on Commander — never "maxed"
}

// Derive rank + sub-tier from season XP.
export function rankProgress(seasonXp: number): RankProgress {
  const xp = Math.max(0, Math.floor(seasonXp));
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (xp >= RANKS[i].min) idx = i;
  }
  const rank = RANKS[idx];
  const rawTier = Math.floor((xp - rank.min) / SUB_TIER_XP) + 1;
  const subTier = rank.prestige ? rawTier : Math.min(rawTier, SUB_TIERS);
  const tierStart = rank.min + (subTier - 1) * SUB_TIER_XP;
  const intoTier = xp - tierStart;
  const roman = toRoman(subTier);
  return {
    rank,
    subTier,
    roman,
    label: `${rank.title} ${roman}`,
    icon: rank.icon,
    xp,
    intoTier,
    tierSpan: SUB_TIER_XP,
    pct: Math.min(100, Math.round((intoTier / SUB_TIER_XP) * 100)),
    prestige: !!rank.prestige,
  };
}

// At a new season the prior rank is demoted one tier; the new season starts at
// that tier's XP floor. Commander→Operator, Operator→Recruit, Recruit→Recruit.
export function demoteStartXp(prevSeasonFinalXp: number): number {
  const idx = rankIndex(prevSeasonFinalXp);
  const demoted = Math.max(0, idx - 1);
  return RANKS[demoted].min;
}

export function rankIndex(xp: number): number {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) if (Math.max(0, xp) >= RANKS[i].min) idx = i;
  return idx;
}

// Local-date key (YYYY-MM-DD) so "today" matches the user's clock, not UTC.
function dayKey(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

const PROSPECTING: EventType[] = [
  "dm_sent",
  "replied",
  "call_booked",
  "closed_won",
];

// Consecutive days (ending today or yesterday) with >=1 prospecting action.
// Yesterday still counts so the streak doesn't "break" before today's work.
export function prospectingStreak(events: EventRow[], now = new Date()): number {
  const days = new Set(
    events.filter((e) => PROSPECTING.includes(e.type)).map((e) => dayKey(e.created_at))
  );
  if (days.size === 0) return 0;

  const today = todayKey(now);
  const yesterday = todayKey(new Date(now.getTime() - 86400000));

  // Start counting from today if active, else yesterday, else streak is 0.
  let cursor: Date;
  if (days.has(today)) cursor = new Date(now);
  else if (days.has(yesterday)) cursor = new Date(now.getTime() - 86400000);
  else return 0;

  let streak = 0;
  while (days.has(todayKey(cursor))) {
    streak++;
    cursor = new Date(cursor.getTime() - 86400000);
  }
  return streak;
}

// Count of a given event type that happened today (local time).
export function countToday(
  events: EventRow[],
  type: EventType,
  now = new Date()
): number {
  const today = todayKey(now);
  return events.filter((e) => e.type === type && dayKey(e.created_at) === today)
    .length;
}

export interface FunnelStep {
  stage: Stage;
  count: number; // total events of this type in the window
  rateFromPrev: number | null; // % conversion from the previous step
}

// Aggregate funnel: counts per stage + step-to-step conversion %.
// This is cohort-agnostic (matches "if I send X DMs, how many replied/booked/closed").
export function funnel(events: EventRow[]): FunnelStep[] {
  const order: Stage[] = ["dm_sent", "replied", "call_booked", "closed_won"];
  const counts = order.map(
    (stage) => events.filter((e) => e.type === stage).length
  );
  return order.map((stage, i) => ({
    stage,
    count: counts[i],
    rateFromPrev:
      i === 0 ? null : counts[i - 1] === 0 ? 0 : Math.round((counts[i] / counts[i - 1]) * 100),
  }));
}

// Filter events to the last N days (for "rolling 30-day" views).
export function withinDays(events: EventRow[], days: number, now = new Date()): EventRow[] {
  const cutoff = now.getTime() - days * 86400000;
  return events.filter((e) => new Date(e.created_at).getTime() >= cutoff);
}

// XP for an event type (re-exported convenience).
export function xpFor(type: EventType): number {
  return XP[type] ?? 0;
}
