// Pure functions: combine closed-won deals (auto) and manual ledger logs into a
// day-level view of the current month. No DB access — mirrors lib/rank.ts style.

import { Contact, FinanceLog } from "./types";

export interface DealRevenue {
  id: string;
  name: string;
  value: number;
  day: string; // YYYY-MM-DD (stage_at date)
}

export interface DayFinancePoint {
  label: string; // day-of-month, e.g. "7"
  day: string; // YYYY-MM-DD
  revenue: number; // deal revenue + manual revenue
  expenses: number; // manual expenses
  net: number;
}

export interface MonthFinance {
  revenue: number; // total revenue this month (deals + manual)
  expenses: number; // total manual expenses this month
  net: number;
  dealRevenue: number; // revenue attributable to closed deals
  manualRevenue: number;
  points: DayFinancePoint[]; // one per day of the month
  deals: DealRevenue[]; // clients closed this month (desc by value)
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

// Build the current-month finance view from CRM deals + manual logs.
export function buildMonthFinance(
  contacts: Contact[],
  logs: FinanceLog[],
  now = new Date()
): MonthFinance {
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Seed one bucket per day of the month.
  const byDay = new Map<string, DayFinancePoint>();
  for (let d = 1; d <= daysInMonth; d++) {
    const day = `${monthPrefix}-${String(d).padStart(2, "0")}`;
    byDay.set(day, { label: String(d), day, revenue: 0, expenses: 0, net: 0 });
  }

  // Closed-won deals → revenue on their close day (stage_at).
  const deals: DealRevenue[] = [];
  let dealRevenue = 0;
  for (const c of contacts) {
    if (c.stage !== "closed_won" || !c.value) continue;
    const day = dayKey(new Date(c.stage_at));
    if (!day.startsWith(monthPrefix)) continue;
    deals.push({ id: c.id, name: c.name, value: c.value, day });
    dealRevenue += c.value;
    const pt = byDay.get(day);
    if (pt) pt.revenue += c.value;
  }

  // Manual ledger logs → revenue or expense on their occurred_on day.
  let manualRevenue = 0;
  let expenses = 0;
  for (const l of logs) {
    if (!l.occurred_on.startsWith(monthPrefix)) continue;
    const pt = byDay.get(l.occurred_on);
    const amount = Math.abs(l.amount);
    if (l.kind === "revenue") {
      manualRevenue += amount;
      if (pt) pt.revenue += amount;
    } else {
      expenses += amount;
      if (pt) pt.expenses += amount;
    }
  }

  const points = Array.from(byDay.values());
  for (const pt of points) pt.net = pt.revenue - pt.expenses;

  const revenue = dealRevenue + manualRevenue;
  deals.sort((a, b) => b.value - a.value);

  return {
    revenue,
    expenses,
    net: revenue - expenses,
    dealRevenue,
    manualRevenue,
    points,
    deals,
  };
}
