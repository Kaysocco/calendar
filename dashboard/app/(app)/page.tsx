import {
  getEvents,
  getContacts,
  getTasks,
  getGoals,
  getTimeBlocks,
  getFinanceLogs,
  seedDefaultGoals,
  ensureSeason,
  settleDays,
} from "@/lib/data";
import {
  rankProgress,
  prospectingStreak,
  funnel,
  withinDays,
} from "@/lib/rank";
import { seasonXp, daysLeftInSeason } from "@/lib/season";
import { goalProgress } from "@/lib/goals";
import { buildMonthFinance } from "@/lib/finance";
import { getWiseData } from "@/lib/wise";
import { getCalendarEvents } from "@/lib/gcal";
import Funnel from "@/app/components/Funnel";
import QuickCapture from "@/app/components/QuickCapture";
import Goals, { GoalItem } from "@/app/components/Goals";
import Sidebar from "@/app/components/Sidebar";
import MotivationalHeader from "@/app/components/MotivationalHeader";
import DailyGoals from "@/app/components/DailyGoals";
import ConversionCard from "@/app/components/ConversionCard";
import FinanceWidget from "@/app/components/FinanceWidget";
import AutoRefresh from "@/app/components/AutoRefresh";
import FollowUpReminders from "@/app/components/FollowUpReminders";
import type { IdleContact } from "@/app/components/FollowUpReminders";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await seedDefaultGoals();
  await settleDays();
  const season = await ensureSeason();
  const [events, contacts, tasks, goals, timeBlocks, financeLogs, wiseData, calendar] =
    await Promise.all([
      getEvents(),
      getContacts(),
      getTasks(),
      getGoals(),
      getTimeBlocks(),
      getFinanceLogs(),
      getWiseData(),
      getCalendarEvents(),
    ]);

  const scheduledTaskIds = new Set(
    timeBlocks.map((b) => b.task_id).filter((id): id is string => !!id)
  );
  const unscheduledTasks = tasks
    .filter((t) => !t.done && !scheduledTaskIds.has(t.id))
    .slice(0, 8)
    .map((t) => ({ id: t.id, title: t.title, priority: t.priority }));

  const xp = seasonXp(events, season);
  const rp = rankProgress(xp);
  const daysLeft = daysLeftInSeason();
  const streak = prospectingStreak(events);
  const funnel30 = funnel(withinDays(events, 30));

  const openContacts = contacts
    .filter((c) => c.stage !== "closed_won" && c.stage !== "closed_lost")
    .map((c) => ({ id: c.id, name: c.name, stage: c.stage }));

  const goalItems: GoalItem[] = goals.map((goal) => ({
    goal,
    state: goalProgress(goal, events),
  }));

  // Prospects idle for 3+ days (not closed): surface as follow-up reminders.
  const IDLE_DAYS = 3;
  const idleContacts: IdleContact[] = contacts
    .filter((c) => c.stage !== "closed_won" && c.stage !== "closed_lost")
    .map((c) => ({
      id: c.id,
      name: c.name,
      stage: c.stage,
      next_action: c.next_action ?? "",
      idleDays: Math.floor(
        (now.getTime() - new Date(c.stage_at).getTime()) / 86_400_000
      ),
    }))
    .filter((c) => c.idleDays >= IDLE_DAYS)
    .sort((a, b) => b.idleDays - a.idleDays);

  // Day-level finance for the current month: closed deals + manual ledger.
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const mf = buildMonthFinance(contacts, financeLogs.logs, now);
  const monthLogs = financeLogs.logs.filter((l) => l.occurred_on.startsWith(monthPrefix));
  const monthLabel = now.toLocaleDateString(undefined, { month: "short", year: "2-digit" });

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden">
      <AutoRefresh />
      <Sidebar
        rp={rp}
        daysLeft={daysLeft}
        tasks={tasks}
        timeBlocks={timeBlocks}
        unscheduled={unscheduledTasks}
        calEvents={calendar.events}
        calAvailable={calendar.available}
      />

      <main className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
        <MotivationalHeader />

        {/* Top row: Daily goals · Quick capture · (Numbers + Finance stacked) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <DailyGoals items={goalItems} />
          <QuickCapture contacts={openContacts} />
          <div className="flex flex-col gap-4">
            <ConversionCard steps={funnel30} streak={streak} />
            <FinanceWidget
              revenue={mf.revenue}
              expenses={mf.expenses}
              net={mf.net}
              dealRevenue={mf.dealRevenue}
              manualRevenue={mf.manualRevenue}
              points={mf.points}
              deals={mf.deals}
              logs={monthLogs}
              monthLabel={monthLabel}
              needsMigration={!financeLogs.available}
              wiseBalances={wiseData.balances}
            />
          </div>
        </div>

        {/* Follow-up reminders — only shown when prospects are idle */}
        <FollowUpReminders contacts={idleContacts} />

        {/* Goals card: monthly / weekly / daily toggle */}
        <Goals items={goalItems} />

        {/* Conversion funnel */}
        <Funnel steps={funnel30} title="Conversion — last 30 days" />
      </main>
    </div>
  );
}
