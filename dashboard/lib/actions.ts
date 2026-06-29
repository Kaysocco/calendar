"use server";

import { revalidatePath } from "next/cache";
import * as data from "./data";
import { ContentStatus, EventType, FinanceKind, Horizon, Priority, Stage } from "./types";
import { hhmmToMin } from "./planner";
import { createCalendarEvent, deleteCalendarEvent } from "./gcal";

// Thin wrappers around the data layer for use as <form action={...}>.
// Each revalidates the affected routes so Server Components re-render.

function refreshAll() {
  revalidatePath("/");
  revalidatePath("/crm");
  revalidatePath("/content");
  revalidatePath("/finance");
  revalidatePath("/rank");
}

// --- CRM ---
export async function addContactAction(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;
  await data.createContact({
    name,
    platform: String(formData.get("platform") ?? "instagram"),
    notes: String(formData.get("notes") ?? ""),
    next_action: String(formData.get("next_action") ?? ""),
  });
  refreshAll();
}

export async function setStageAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const stage = String(formData.get("stage") ?? "") as Stage;
  if (!id || !stage) return;
  const rawValue = formData.get("value");
  const value = rawValue != null && rawValue !== "" ? Number(rawValue) : undefined;
  await data.setStage(id, stage, value);
  refreshAll();
}

export async function updateContactAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const rawValue = formData.get("value");
  await data.updateContact(id, {
    name: String(formData.get("name") ?? "").trim(),
    platform: String(formData.get("platform") ?? "instagram"),
    notes: String(formData.get("notes") ?? ""),
    next_action: String(formData.get("next_action") ?? ""),
    value: rawValue != null && rawValue !== "" ? Number(rawValue) : 0,
  });
  refreshAll();
}

export async function deleteContactAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.deleteContact(id);
  refreshAll();
}

// --- Content ---
export async function addContentAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  await data.addContent({
    title,
    platform: String(formData.get("platform") ?? "x"),
    format: String(formData.get("format") ?? "short"),
  });
  refreshAll();
}

export async function setContentStatusAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as ContentStatus;
  if (!id || !status) return;
  await data.setContentStatus(id, status);
  refreshAll();
}

export async function deleteContentAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.deleteContent(id);
  refreshAll();
}

// --- Tasks ---
export async function addTaskAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const priority = (Number(formData.get("priority") ?? 3) || 3) as Priority;
  await data.addTask({ title, priority });
  refreshAll();
}

export async function setTaskPriorityAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const priority = (Number(formData.get("priority") ?? 0) || 0) as Priority;
  if (!id || priority < 1 || priority > 4) return;
  await data.setTaskPriority(id, priority);
  refreshAll();
}

export async function toggleTaskAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.toggleTask(id, String(formData.get("done") ?? "") === "true");
  refreshAll();
}

export async function deleteTaskAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.deleteTask(id);
  refreshAll();
}

// --- Goals ---
export async function addGoalAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const horizon = String(formData.get("horizon") ?? "daily") as Horizon;
  if (!title) return;
  const metricRaw = String(formData.get("metric") ?? "").trim();
  const targetRaw = formData.get("target");
  await data.addGoal({
    title,
    horizon,
    metric: metricRaw ? (metricRaw as EventType) : null,
    target: targetRaw != null && targetRaw !== "" ? Number(targetRaw) : 1,
  });
  refreshAll();
}

export async function bumpGoalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const delta = Number(formData.get("delta") ?? 1) || 1;
  await data.bumpGoalProgress(id, delta);
  refreshAll();
}

export async function toggleGoalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.toggleGoal(id, String(formData.get("done") ?? "") === "true");
  refreshAll();
}

export async function deleteGoalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.deleteGoal(id);
  refreshAll();
}

// --- Day planner (time blocks) ---
export async function autoPlanDayAction() {
  await data.autoPlanDay();
  refreshAll();
}

export async function scheduleTaskAction(formData: FormData) {
  const taskId = String(formData.get("task_id") ?? "");
  if (!taskId) return;
  await data.scheduleTask(taskId);
  refreshAll();
}

export async function addBlockAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const startRaw = String(formData.get("start") ?? ""); // HH:MM
  if (!title || !startRaw) return;
  await data.addTimeBlock({
    title,
    start_min: hhmmToMin(startRaw),
    duration_min: Number(formData.get("duration") ?? 30) || 30,
  });
  refreshAll();
}

export async function updateBlockAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  const startRaw = String(formData.get("start") ?? "");
  await data.updateTimeBlock(id, {
    start_min: startRaw ? hhmmToMin(startRaw) : undefined,
    duration_min: Number(formData.get("duration") ?? 0) || undefined,
  });
  refreshAll();
}

export async function toggleBlockAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.toggleTimeBlock(id, String(formData.get("done") ?? "") === "true");
  refreshAll();
}

export async function deleteBlockAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.deleteTimeBlock(id);
  refreshAll();
}

// --- Google Calendar (two-way; books into the real calendar) ---
export async function createCalendarEventAction(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const start = String(formData.get("start") ?? ""); // HH:MM, today
  if (!title || !start) return;
  const duration = Number(formData.get("duration") ?? 30) || 30;
  const now = new Date();
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  // Local datetime (no TZ suffix) so it books at the time on the user's clock.
  await createCalendarEvent({
    title,
    startISO: `${day}T${start}:00`,
    durationMin: duration,
  });
  revalidatePath("/");
}

export async function deleteCalendarEventAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await deleteCalendarEvent(id);
  revalidatePath("/");
}

// --- Rank rewards ---
export async function setRankRewardAction(formData: FormData) {
  const rankKey = String(formData.get("rank_key") ?? "").trim();
  if (!rankKey) return;
  await data.setRankReward(rankKey, String(formData.get("reward") ?? "").trim());
  refreshAll();
}

// --- Journal (0 XP — just capture) ---
export async function addJournalAction(formData: FormData) {
  const content = String(formData.get("content") ?? "").trim();
  if (!content) return;
  await data.addJournal(content, content.slice(0, 80));
  refreshAll();
}

// --- Finance ---
export async function upsertFinanceAction(formData: FormData) {
  let month = String(formData.get("month") ?? "");
  if (!month) return;
  // <input type="month"> yields YYYY-MM; the column wants a date (first of month).
  if (/^\d{4}-\d{2}$/.test(month)) month = `${month}-01`;
  await data.upsertFinance({
    month, // YYYY-MM-DD (first of month)
    revenue: Number(formData.get("revenue") ?? 0),
    expenses: Number(formData.get("expenses") ?? 0),
    cash: Number(formData.get("cash") ?? 0),
  });
  refreshAll();
}

// --- Finance logs (day-level manual ledger) ---
export async function addFinanceLogAction(formData: FormData) {
  const amount = Number(formData.get("amount") ?? 0);
  if (!amount) return;
  const kind = String(formData.get("kind") ?? "expense") as FinanceKind;
  const occurred_on =
    String(formData.get("occurred_on") ?? "") || new Date().toISOString().slice(0, 10);
  await data.addFinanceLog({
    occurred_on,
    kind: kind === "revenue" ? "revenue" : "expense",
    amount,
    category: String(formData.get("category") ?? "other").trim() || "other",
    note: String(formData.get("note") ?? "").trim(),
  });
  refreshAll();
}

export async function deleteFinanceLogAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return;
  await data.deleteFinanceLog(id);
  refreshAll();
}
