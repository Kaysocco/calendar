// Tunable targets. Adjust to taste.
import { Horizon, Priority } from "./types";

export const DAILY_DM_TARGET = 10;
export const DAILY_CONTENT_TARGET = 1;

// XP for completing a task, weighted by priority (1 = Critical … 4 = Low).
// Critical tasks reward heaviest — they're the day's real priorities.
export const TASK_XP: Record<Priority, number> = {
  1: 40,
  2: 20,
  3: 10,
  4: 5,
};

// XP for hitting a goal, by horizon.
export const GOAL_XP: Record<Horizon, number> = {
  daily: 15,
  weekly: 40,
  monthly: 100,
};

// ---- Penalties (the score can go DOWN) -------------------------------------
// At day's end, missed daily goals and unfinished Critical tasks cost points.
// Penalties scale by rank and start at Operator (Recruit gets grace). The hit
// for unfinished Critical tasks is heavier than for missed daily goals — both
// sides matter, but the priorities matter most.
export const PENALTY_GOAL: Record<string, number> = {
  recruit: 0,
  operator: 10,
  commander: 20,
};
export const PENALTY_TASK: Record<string, number> = {
  recruit: 0,
  operator: 30,
  commander: 60,
};

// ---- Day planner -----------------------------------------------------------
// Working window the auto-planner fills (minutes from midnight). 8:00 → 20:00.
export const DAY_START_MIN = 8 * 60;
export const DAY_END_MIN = 20 * 60;

// Default block length when auto-planning, by task priority (minutes). The block
// can be resized afterward (semi-automatic).
export const BLOCK_DEFAULT_MIN: Record<Priority, number> = {
  1: 60,
  2: 45,
  3: 30,
  4: 30,
};
