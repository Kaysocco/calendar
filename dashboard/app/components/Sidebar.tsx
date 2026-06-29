"use client";

import Link from "next/link";
import { RankProgress, toRoman } from "@/lib/rank";
import { Task, TimeBlock } from "@/lib/types";
import type { CalEvent } from "@/lib/gcal";
import DayPlanner from "./DayPlanner";
import CalendarPanel from "./CalendarPanel";

const PRIORITY_DOT: Record<number, string> = {
  1: "bg-danger",
  2: "bg-warn",
  3: "bg-text/60",
  4: "bg-muted/40",
};

export default function Sidebar({
  rp,
  daysLeft,
  tasks,
  timeBlocks,
  unscheduled,
  calEvents,
  calAvailable,
}: {
  rp: RankProgress;
  daysLeft: number;
  tasks: Task[];
  timeBlocks: TimeBlock[];
  unscheduled: { id: string; title: string; priority: number }[];
  calEvents: CalEvent[];
  calAvailable: boolean;
}) {
  const openTasks = tasks.filter((t) => !t.done).slice(0, 12);

  return (
    <aside className="w-64 shrink-0 border-r border-border flex flex-col overflow-y-auto bg-bg">
      {/* Rank section */}
      <Link
        href="/rank"
        className="p-5 border-b border-border hover:bg-border/20 transition-colors block shrink-0"
      >
        <div className="flex items-center gap-3">
          <span className="text-3xl leading-none">{rp.icon}</span>
          <div>
            <div className="text-[10px] uppercase tracking-widest text-muted">Rank</div>
            <div className="text-lg font-bold text-accent leading-tight">{rp.label}</div>
          </div>
          <div className="ml-auto text-right">
            <div className="stat text-sm font-bold text-text">{rp.xp.toLocaleString()}</div>
            <div className="text-[10px] text-muted">XP</div>
          </div>
        </div>
        <div className="mt-3">
          <div className="h-1.5 rounded-full bg-border/40 overflow-hidden">
            <div
              className="h-full rounded-full bg-accent transition-all"
              style={{ width: `${rp.pct}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-muted mt-1">
            <span>
              {rp.prestige
                ? `${rp.tierSpan - rp.intoTier} XP → ${rp.rank.title} ${toRoman(rp.subTier + 1)}`
                : `${rp.tierSpan - rp.intoTier} XP to next tier`}
            </span>
            <span>{daysLeft}d left</span>
          </div>
        </div>
      </Link>

      {/* Open tasks */}
      <div className="p-4 border-b border-border shrink-0">
        <div className="text-[10px] uppercase tracking-widest text-muted font-semibold mb-2">
          Open Tasks
        </div>
        {openTasks.length === 0 ? (
          <p className="text-xs text-muted">All clear. 🎉</p>
        ) : (
          <div className="flex flex-col gap-1.5">
            {openTasks.map((t) => (
              <div key={t.id} className="flex items-center gap-2 min-w-0">
                <div
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    PRIORITY_DOT[t.priority] ?? "bg-muted/40"
                  }`}
                />
                <span className="text-xs text-text truncate">{t.title}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Day Planner + Google Calendar (both "today's schedule") */}
      <div className="flex-1 p-3 flex flex-col gap-3">
        <DayPlanner blocks={timeBlocks} unscheduled={unscheduled} />
        <CalendarPanel events={calEvents} available={calAvailable} />
      </div>
    </aside>
  );
}
