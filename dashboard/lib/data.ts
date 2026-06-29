import "server-only";
import { db } from "./supabaseServer";
import {
  Contact,
  ContentItem,
  ContentStatus,
  EventRow,
  EventType,
  FinanceEntry,
  FinanceKind,
  FinanceLog,
  Goal,
  Horizon,
  JournalEntry,
  Priority,
  RankReward,
  Season,
  Stage,
  Task,
  TimeBlock,
  XP,
} from "./types";
import {
  BLOCK_DEFAULT_MIN,
  DAY_END_MIN,
  DAY_START_MIN,
  GOAL_XP,
  PENALTY_GOAL,
  PENALTY_TASK,
  TASK_XP,
} from "./config";
import { demoteStartXp, rankProgress } from "./rank";
import {
  addDays,
  dayMetricGoalsMet,
  endOfDay,
  isoDay,
  monthStartIso,
  p1TasksMissed,
  startOfDay,
} from "./season";
import { Interval, planPlacements } from "./planner";

// Table-not-found — used so reads can degrade gracefully before a new table's
// migration has been applied in Supabase. PostgREST reports a missing table as
// PGRST205 (not in schema cache); the raw Postgres code is 42P01.
function isMissingTable(error: { code?: string }): boolean {
  return error?.code === "PGRST205" || error?.code === "42P01";
}

// ---------------------------------------------------------------
// READS
// ---------------------------------------------------------------
export async function getContacts(): Promise<Contact[]> {
  const { data, error } = await db
    .from("contacts")
    .select("*")
    .order("stage_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Contact[];
}

export async function getEvents(): Promise<EventRow[]> {
  const { data, error } = await db
    .from("events")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as EventRow[];
}

export async function getContentItems(): Promise<ContentItem[]> {
  const { data, error } = await db
    .from("content_items")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as ContentItem[];
}

export async function getFinance(): Promise<FinanceEntry[]> {
  const { data, error } = await db
    .from("finance_entries")
    .select("*")
    .order("month", { ascending: true });
  if (error) throw error;
  return (data ?? []) as FinanceEntry[];
}

export async function getJournal(): Promise<JournalEntry[]> {
  const { data, error } = await db
    .from("journal_entries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return (data ?? []) as JournalEntry[];
}

export async function getTasks(): Promise<Task[]> {
  const { data, error } = await db
    .from("tasks")
    .select("*")
    .order("done", { ascending: true })
    .order("priority", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Task[];
}

export async function getGoals(): Promise<Goal[]> {
  const { data, error } = await db
    .from("goals")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) throw error;
  return (data ?? []) as Goal[];
}

// ---------------------------------------------------------------
// WRITE HELPERS  (shared by Server Actions and the Telegram webhook)
// ---------------------------------------------------------------
// `xp` defaults to the type's table value; pass an override for variable-XP
// events like task_done (priority-weighted) and goal_done (per horizon).
export async function logEvent(
  type: EventType,
  contactId: string | null = null,
  meta: Record<string, unknown> = {},
  xp?: number
): Promise<void> {
  const { error } = await db.from("events").insert({
    type,
    contact_id: contactId,
    xp: xp ?? XP[type] ?? 0,
    meta,
  });
  if (error) throw error;
}

// Create a contact at the "DM sent" stage and log the dm_sent event.
export async function createContact(input: {
  name: string;
  platform?: string;
  notes?: string;
  next_action?: string;
}): Promise<Contact> {
  const { data, error } = await db
    .from("contacts")
    .insert({
      name: input.name,
      platform: input.platform ?? "instagram",
      notes: input.notes ?? "",
      next_action: input.next_action ?? "",
      stage: "dm_sent",
    })
    .select("*")
    .single();
  if (error) throw error;
  await logEvent("dm_sent", data.id, { name: input.name });
  return data as Contact;
}

// Move a contact to a new stage. Logs the matching event (which carries XP).
export async function setStage(
  contactId: string,
  stage: Stage,
  value?: number
): Promise<void> {
  const patch: Record<string, unknown> = {
    stage,
    stage_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  if (typeof value === "number") patch.value = value;
  const { error } = await db.from("contacts").update(patch).eq("id", contactId);
  if (error) throw error;
  await logEvent(stage as EventType, contactId);
}

export async function updateContact(
  contactId: string,
  fields: Partial<Pick<Contact, "name" | "platform" | "notes" | "next_action" | "value">>
): Promise<void> {
  const { error } = await db
    .from("contacts")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", contactId);
  if (error) throw error;
}

export async function deleteContact(contactId: string): Promise<void> {
  const { error } = await db.from("contacts").delete().eq("id", contactId);
  if (error) throw error;
}

// --- Content ---
export async function addContent(input: {
  title: string;
  platform?: string;
  format?: string;
}): Promise<ContentItem> {
  const { data, error } = await db
    .from("content_items")
    .insert({
      title: input.title,
      platform: input.platform ?? "x",
      format: input.format ?? "short",
      status: "idea",
    })
    .select("*")
    .single();
  if (error) throw error;
  await logEvent("content_created", null, { title: input.title });
  return data as ContentItem;
}

export async function setContentStatus(
  id: string,
  status: ContentStatus
): Promise<void> {
  const patch: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (status === "done") patch.published_at = new Date().toISOString();
  const { error } = await db.from("content_items").update(patch).eq("id", id);
  if (error) throw error;
  if (status === "done") await logEvent("content_published", null, { id });
}

export async function deleteContent(id: string): Promise<void> {
  const { error } = await db.from("content_items").delete().eq("id", id);
  if (error) throw error;
}

// --- Finance ---
export async function upsertFinance(input: {
  month: string; // YYYY-MM-DD (first of month)
  revenue: number;
  expenses: number;
  cash: number;
}): Promise<void> {
  const { error } = await db
    .from("finance_entries")
    .upsert(input, { onConflict: "month" });
  if (error) throw error;
}

// --- Finance logs (day-level manual ledger) ---
// Reads degrade gracefully if the table hasn't been created yet (returns []),
// so the app keeps rendering until the schema migration is run in Supabase.
// Returns the logs plus whether the table exists yet, so the UI can prompt for
// the migration instead of silently showing an empty ledger.
export async function getFinanceLogs(): Promise<{
  logs: FinanceLog[];
  available: boolean;
}> {
  const { data, error } = await db
    .from("finance_logs")
    .select("*")
    .order("occurred_on", { ascending: true });
  if (error) {
    if (isMissingTable(error)) return { logs: [], available: false };
    throw error;
  }
  return { logs: (data ?? []) as FinanceLog[], available: true };
}

export async function addFinanceLog(input: {
  occurred_on: string; // YYYY-MM-DD
  kind: FinanceKind;
  amount: number;
  category: string;
  note: string;
}): Promise<void> {
  const { error } = await db.from("finance_logs").insert({
    occurred_on: input.occurred_on,
    kind: input.kind,
    amount: Math.abs(input.amount),
    category: input.category,
    note: input.note,
  });
  if (error) throw error;
}

export async function deleteFinanceLog(id: string): Promise<void> {
  const { error } = await db.from("finance_logs").delete().eq("id", id);
  if (error) throw error;
}

// --- Journal ---
// Journals earn 0 XP (see XP map) — captured here as an inbox, then pulled into
// brain/journal/ by tools/sync_journal.py. We still log a journal event so it
// shows in the activity feed, just without rewarding XP.
export async function addJournal(content: string, summary = ""): Promise<void> {
  const { error } = await db
    .from("journal_entries")
    .insert({ content, summary });
  if (error) throw error;
  await logEvent("journal", null, {});
}

// --- Tasks (prioritized to-do) ---
export async function addTask(input: {
  title: string;
  priority?: Priority;
}): Promise<void> {
  const { error } = await db.from("tasks").insert({
    title: input.title,
    priority: input.priority ?? 3,
  });
  if (error) throw error;
}

// Shift a task between priority levels (the ▲/▼ controls).
export async function setTaskPriority(
  id: string,
  priority: Priority
): Promise<void> {
  const { error } = await db.from("tasks").update({ priority }).eq("id", id);
  if (error) throw error;
}

// Toggle done. Completing logs a priority-weighted task_done event (XP).
// Un-completing leaves the earned XP (events are append-only).
export async function toggleTask(id: string, done: boolean): Promise<void> {
  const { data, error } = await db
    .from("tasks")
    .update({ done, completed_at: done ? new Date().toISOString() : null })
    .eq("id", id)
    .select("priority")
    .single();
  if (error) throw error;
  if (done) {
    const priority = (data?.priority ?? 3) as Priority;
    await logEvent("task_done", null, { priority }, TASK_XP[priority]);
  }
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await db.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

// --- Goals (daily | weekly | monthly) ---
export async function addGoal(input: {
  title: string;
  horizon: Horizon;
  metric?: EventType | null;
  target?: number;
}): Promise<void> {
  const { error } = await db.from("goals").insert({
    title: input.title,
    horizon: input.horizon,
    metric: input.metric ?? null,
    target: input.target ?? 1,
  });
  if (error) throw error;
}

// Bump manual-goal progress; auto-marks done (with XP) when target is reached.
export async function bumpGoalProgress(
  id: string,
  delta: number
): Promise<void> {
  const { data: goal, error: readErr } = await db
    .from("goals")
    .select("*")
    .eq("id", id)
    .single();
  if (readErr) throw readErr;
  const g = goal as Goal;
  const progress = Math.max(0, g.progress + delta);
  const done = progress >= g.target;
  const { error } = await db
    .from("goals")
    .update({ progress, done, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
  if (done && !g.done) await logEvent("goal_done", null, { id }, GOAL_XP[g.horizon]);
}

// Explicit done toggle (for manual goals). Awards XP on the false→true edge.
export async function toggleGoal(id: string, done: boolean): Promise<void> {
  const { data: goal, error: readErr } = await db
    .from("goals")
    .select("*")
    .eq("id", id)
    .single();
  if (readErr) throw readErr;
  const g = goal as Goal;
  const { error } = await db
    .from("goals")
    .update({ done, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
  if (done && !g.done) await logEvent("goal_done", null, { id }, GOAL_XP[g.horizon]);
}

export async function deleteGoal(id: string): Promise<void> {
  const { error } = await db.from("goals").delete().eq("id", id);
  if (error) throw error;
}

// Create the default daily goals once, if the user has none yet. Called from the
// home page so the system feels alive on first load (idempotent: only seeds when
// the goals table is empty).
export async function seedDefaultGoals(): Promise<void> {
  const { count, error } = await db
    .from("goals")
    .select("id", { count: "exact", head: true });
  if (error) throw error;
  if ((count ?? 0) > 0) return;
  const { DAILY_DM_TARGET, DAILY_CONTENT_TARGET } = await import("./config");
  const { error: insErr } = await db.from("goals").insert([
    { title: "Send Looms", horizon: "daily", metric: "dm_sent", target: DAILY_DM_TARGET },
    { title: "Ship content", horizon: "daily", metric: "content_published", target: DAILY_CONTENT_TARGET },
  ]);
  if (insErr) throw insErr;
}

// ---------------------------------------------------------------
// RANK SEASONS + DAILY SETTLEMENT
// ---------------------------------------------------------------

// Insert an event with an explicit created_at (used to date penalty events to
// the day they belong to so season math and compounding stay correct).
async function insertEvent(
  type: EventType,
  meta: Record<string, unknown>,
  xp: number,
  createdAt: string
): Promise<EventRow> {
  const { data, error } = await db
    .from("events")
    .insert({ type, xp, meta, created_at: createdAt })
    .select("*")
    .single();
  if (error) throw error;
  return data as EventRow;
}

// Get the current month's season row, creating it (with the demotion baseline)
// on the first visit of a new month.
export async function ensureSeason(): Promise<Season> {
  const month = monthStartIso();
  const { data: existing } = await db
    .from("seasons")
    .select("*")
    .eq("month", month)
    .maybeSingle();
  if (existing) return existing as Season;

  // Derive the carry-in floor from the most recent prior season.
  let start_xp = 0;
  let prev_rank: string | null = null;
  const { data: prevRows } = await db
    .from("seasons")
    .select("*")
    .lt("month", month)
    .order("month", { ascending: false })
    .limit(1);
  const prev = prevRows?.[0] as Season | undefined;
  if (prev) {
    const { data: evs } = await db
      .from("events")
      .select("xp")
      .gte("created_at", prev.month)
      .lt("created_at", month);
    const prevFinal =
      (prev.start_xp ?? 0) +
      (evs ?? []).reduce((s, e) => s + ((e as { xp: number }).xp ?? 0), 0);
    prev_rank = rankProgress(prevFinal).rank.key;
    start_xp = demoteStartXp(prevFinal);
  }

  const { data: inserted, error } = await db
    .from("seasons")
    .insert({ month, start_xp, prev_rank })
    .select("*")
    .single();
  if (error) throw error;
  return inserted as Season;
}

// Judge every unsettled past day of the current season: missed daily goals and
// unfinished Critical tasks each cost rank-scaled points (logged as negative
// 'penalty' events dated to that day). Idempotent via the daily_settlements
// table. Recruit days get grace (no penalties).
export async function settleDays(): Promise<void> {
  const season = await ensureSeason();
  const now = new Date();
  const monthStart = new Date(`${season.month}T00:00:00`);
  const yesterday = addDays(startOfDay(now), -1);
  if (yesterday < monthStart) return; // first day of the month — nothing closed yet

  const [events, tasks, goals] = await Promise.all([
    getEvents(),
    getTasks(),
    getGoals(),
  ]);
  const { data: settledRows } = await db
    .from("daily_settlements")
    .select("day")
    .gte("day", season.month);
  const settled = new Set((settledRows ?? []).map((r) => (r as { day: string }).day));

  // Mutable, ascending event list so penalties compound across days.
  const evAsc = [...events].sort((a, b) =>
    a.created_at < b.created_at ? -1 : 1
  );

  for (let d = new Date(monthStart); d <= yesterday; d = addDays(d, 1)) {
    const dayIso = isoDay(d);
    if (settled.has(dayIso)) continue;

    const eod = endOfDay(d);
    const eodIso = eod.toISOString();
    const xpEnd = Math.max(
      0,
      (season.start_xp ?? 0) +
        evAsc
          .filter((e) => e.created_at >= season.month && e.created_at <= eodIso)
          .reduce((s, e) => s + (e.xp ?? 0), 0)
    );
    const rankKey = rankProgress(xpEnd).rank.key;

    let goal_penalty = 0;
    let task_penalty = 0;
    if (rankKey !== "recruit") {
      if (!dayMetricGoalsMet(d, goals, evAsc)) goal_penalty = PENALTY_GOAL[rankKey] ?? 0;
      if (p1TasksMissed(d, tasks)) task_penalty = PENALTY_TASK[rankKey] ?? 0;
    }

    if (goal_penalty > 0) {
      const row = await insertEvent("penalty", { day: dayIso, kind: "goal" }, -goal_penalty, eodIso);
      evAsc.push(row);
    }
    if (task_penalty > 0) {
      const row = await insertEvent("penalty", { day: dayIso, kind: "task" }, -task_penalty, eodIso);
      evAsc.push(row);
    }
    evAsc.sort((a, b) => (a.created_at < b.created_at ? -1 : 1));

    await db
      .from("daily_settlements")
      .insert({ day: dayIso, goal_penalty, task_penalty });
  }
}

// --- Rank rewards (personal reward per rank) ---
export async function getRankRewards(): Promise<RankReward[]> {
  const { data, error } = await db.from("rank_rewards").select("*");
  if (error) throw error;
  return (data ?? []) as RankReward[];
}

export async function setRankReward(rankKey: string, reward: string): Promise<void> {
  const { error } = await db
    .from("rank_rewards")
    .upsert(
      { rank_key: rankKey, reward, updated_at: new Date().toISOString() },
      { onConflict: "rank_key" }
    );
  if (error) throw error;
}

// ---------------------------------------------------------------
// DAY PLANNER (time blocks)
// ---------------------------------------------------------------
export async function getTimeBlocks(day = isoDay(new Date())): Promise<TimeBlock[]> {
  const { data, error } = await db
    .from("time_blocks")
    .select("*")
    .eq("day", day)
    .order("start_min", { ascending: true });
  if (error) throw error;
  return (data ?? []) as TimeBlock[];
}

export async function addTimeBlock(input: {
  title: string;
  start_min: number;
  duration_min: number;
  day?: string;
  task_id?: string | null;
}): Promise<void> {
  const { error } = await db.from("time_blocks").insert({
    title: input.title,
    start_min: input.start_min,
    duration_min: input.duration_min,
    day: input.day ?? isoDay(new Date()),
    task_id: input.task_id ?? null,
  });
  if (error) throw error;
}

export async function updateTimeBlock(
  id: string,
  fields: { start_min?: number; duration_min?: number }
): Promise<void> {
  const { error } = await db
    .from("time_blocks")
    .update({ ...fields, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function toggleTimeBlock(id: string, done: boolean): Promise<void> {
  const { error } = await db
    .from("time_blocks")
    .update({ done, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deleteTimeBlock(id: string): Promise<void> {
  const { error } = await db.from("time_blocks").delete().eq("id", id);
  if (error) throw error;
}

// Tasks eligible for planning today: not done, due today or earlier, and not
// already on the timeline. Sorted Critical-first so they land earliest.
async function planCandidates(day: string): Promise<Task[]> {
  const [tasks, blocks] = await Promise.all([getTasks(), getTimeBlocks(day)]);
  const scheduled = new Set(blocks.map((b) => b.task_id).filter(Boolean));
  return tasks
    .filter((t) => !t.done && t.due_date <= day && !scheduled.has(t.id))
    .sort((a, b) =>
      a.priority !== b.priority
        ? a.priority - b.priority
        : a.created_at < b.created_at
        ? -1
        : 1
    );
}

// Auto-place today's open tasks into the open gaps of the working day.
export async function autoPlanDay(day = isoDay(new Date())): Promise<number> {
  const candidates = await planCandidates(day);
  if (candidates.length === 0) return 0;
  const existing: Interval[] = (await getTimeBlocks(day)).map((b) => ({
    start: b.start_min,
    end: b.start_min + b.duration_min,
  }));
  const placements = planPlacements(
    existing,
    candidates.map((t) => ({ id: t.id, durationMin: BLOCK_DEFAULT_MIN[t.priority] })),
    DAY_START_MIN,
    DAY_END_MIN
  );
  if (placements.length === 0) return 0;
  const byId = new Map(candidates.map((t) => [t.id, t]));
  const rows = placements.map((p) => ({
    task_id: p.id,
    title: byId.get(p.id)?.title ?? "Task",
    day,
    start_min: p.start,
    duration_min: p.durationMin,
  }));
  const { error } = await db.from("time_blocks").insert(rows);
  if (error) throw error;
  return rows.length;
}

// Place a single task at the earliest free slot today.
export async function scheduleTask(taskId: string, day = isoDay(new Date())): Promise<void> {
  const [tasks, blocks] = await Promise.all([getTasks(), getTimeBlocks(day)]);
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return;
  const existing: Interval[] = blocks.map((b) => ({
    start: b.start_min,
    end: b.start_min + b.duration_min,
  }));
  const [placement] = planPlacements(
    existing,
    [{ id: task.id, durationMin: BLOCK_DEFAULT_MIN[task.priority] }],
    DAY_START_MIN,
    DAY_END_MIN
  );
  if (!placement) return;
  await addTimeBlock({
    title: task.title,
    start_min: placement.start,
    duration_min: placement.durationMin,
    day,
    task_id: task.id,
  });
}

// ---------------------------------------------------------------
// CLASSIFICATION DISPATCH  (used by the Telegram webhook)
// Routes a structured classification result to the right table.
// ---------------------------------------------------------------
export type Classification =
  | { kind: "crm"; name: string; platform?: string; stage?: Stage; notes?: string }
  | { kind: "content"; title: string; platform?: string; format?: string }
  | { kind: "journal"; content: string; summary?: string };

export async function applyClassification(c: Classification): Promise<string> {
  if (c.kind === "crm") {
    // Try to match an existing contact by name (case-insensitive); if found and
    // a new stage is given, advance them. Otherwise create a fresh contact.
    const { data: existing } = await db
      .from("contacts")
      .select("*")
      .ilike("name", c.name)
      .limit(1)
      .maybeSingle();

    if (existing) {
      if (c.stage && c.stage !== existing.stage) {
        await setStage(existing.id, c.stage);
        return `Moved ${c.name} → ${c.stage}`;
      }
      if (c.notes) {
        await updateContact(existing.id, {
          notes: [existing.notes, c.notes].filter(Boolean).join("\n"),
        });
      }
      return `Updated ${c.name}`;
    }

    const created = await createContact({
      name: c.name,
      platform: c.platform,
      notes: c.notes,
    });
    if (c.stage && c.stage !== "dm_sent") await setStage(created.id, c.stage);
    return `Logged new contact: ${c.name}`;
  }

  if (c.kind === "content") {
    await addContent({ title: c.title, platform: c.platform, format: c.format });
    return `Saved content idea: ${c.title}`;
  }

  await addJournal(c.content, c.summary ?? "");
  return "Saved journal entry";
}
