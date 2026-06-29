// Shared types + the single source of truth for stages, XP, and ranks.

export type Stage =
  | "dm_sent"
  | "replied"
  | "call_booked"
  | "closed_won"
  | "closed_lost";

export type EventType =
  | "dm_sent"
  | "replied"
  | "call_booked"
  | "closed_won"
  | "closed_lost"
  | "content_created"
  | "content_published"
  | "task_done"
  | "goal_done"
  | "penalty"
  | "journal";

export type ContentStatus = "idea" | "in_production" | "done";

// Prioritized to-do. 1 = Critical (top) .. 4 = Low (bottom).
export type Priority = 1 | 2 | 3 | 4;

export type Horizon = "daily" | "weekly" | "monthly";

export interface Contact {
  id: string;
  name: string;
  platform: string;
  stage: Stage;
  notes: string;
  next_action: string;
  value: number;
  created_at: string;
  stage_at: string;
  updated_at: string;
}

export interface EventRow {
  id: string;
  contact_id: string | null;
  type: EventType;
  xp: number;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface ContentItem {
  id: string;
  title: string;
  platform: string;
  format: string;
  status: ContentStatus;
  created_at: string;
  published_at: string | null;
  updated_at: string;
}

export interface FinanceEntry {
  id: string;
  month: string; // YYYY-MM-DD (first of month)
  revenue: number;
  expenses: number;
  cash: number;
  created_at: string;
}

export type FinanceKind = "revenue" | "expense";

export interface FinanceLog {
  id: string;
  occurred_on: string; // YYYY-MM-DD
  kind: FinanceKind;
  amount: number; // always positive; kind sets the sign
  category: string; // business | personal | groceries | software | client | other
  note: string;
  created_at: string;
}

// Suggested categories for the manual ledger, grouped by kind.
export const FINANCE_CATEGORIES: Record<FinanceKind, string[]> = {
  revenue: ["client", "other"],
  expense: ["business", "personal", "groceries", "software", "other"],
};

export interface JournalEntry {
  id: string;
  content: string;
  summary: string;
  created_at: string;
  synced_at: string | null;
}

export interface Task {
  id: string;
  title: string;
  priority: Priority;
  done: boolean;
  due_date: string; // YYYY-MM-DD
  created_at: string;
  completed_at: string | null;
}

export interface Goal {
  id: string;
  title: string;
  horizon: Horizon;
  metric: EventType | null; // null = manual progress
  target: number;
  progress: number; // used only when metric is null
  period_start: string; // YYYY-MM-DD
  done: boolean;
  created_at: string;
  updated_at: string;
}

export interface Season {
  id: string;
  month: string; // YYYY-MM-DD (first of month)
  start_xp: number; // carried-in floor after demotion
  prev_rank: string | null;
  created_at: string;
}

export interface DailySettlement {
  id: string;
  day: string; // YYYY-MM-DD
  goal_penalty: number;
  task_penalty: number;
  created_at: string;
}

export interface RankReward {
  id: string;
  rank_key: string;
  reward: string;
  updated_at: string;
}

export interface TimeBlock {
  id: string;
  task_id: string | null;
  title: string;
  day: string; // YYYY-MM-DD
  start_min: number; // minutes from midnight
  duration_min: number;
  done: boolean;
  created_at: string;
  updated_at: string;
}

// ---- The funnel, in order. Used everywhere we render the pipeline. ----
export const STAGES: { key: Stage; label: string; short: string }[] = [
  { key: "dm_sent", label: "Loom Sent", short: "Looms" },
  { key: "replied", label: "Replied", short: "Replies" },
  { key: "call_booked", label: "Call Booked", short: "Calls" },
  { key: "closed_won", label: "Closed Won", short: "Won" },
  { key: "closed_lost", label: "Closed Lost", short: "Lost" },
];

// XP awarded per event type. The whole gamification layer keys off this.
// task_done / goal_done carry variable XP passed explicitly at log time (see
// TASK_XP / GOAL_XP in config), so their base here is 0. journal is 0 on
// purpose: the operator OS rewards *operating*, not thinking — journals are
// just captured thoughts (synced to the second brain).
export const XP: Record<EventType, number> = {
  dm_sent: 5,
  replied: 10,
  call_booked: 25,
  closed_won: 100,
  closed_lost: 0,
  content_created: 5,
  content_published: 20,
  task_done: 0,
  goal_done: 0,
  penalty: 0, // negative XP passed explicitly at settlement time
  journal: 0,
};
