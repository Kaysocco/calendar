"use client";

import { useRef } from "react";
import { TimeBlock } from "@/lib/types";
import { minToHHMM, rangeLabel } from "@/lib/planner";
import {
  autoPlanDayAction,
  addBlockAction,
  updateBlockAction,
  toggleBlockAction,
  deleteBlockAction,
  scheduleTaskAction,
} from "@/lib/actions";

const DURATIONS = [15, 30, 45, 60, 90, 120];

function BlockRow({ block }: { block: TimeBlock }) {
  return (
    <div className="flex items-start gap-3 group">
      <div className="w-1 self-stretch rounded-full bg-accent/60 shrink-0" />
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <form action={toggleBlockAction}>
            <input type="hidden" name="id" value={block.id} />
            <input type="hidden" name="done" value={(!block.done).toString()} />
            <button
              type="submit"
              className={`h-4 w-4 rounded border flex items-center justify-center text-[10px] ${
                block.done
                  ? "bg-accent border-accent text-[#04130a]"
                  : "border-border hover:border-accent-dim"
              }`}
              title={block.done ? "Mark not done" : "Mark done"}
            >
              {block.done ? "✓" : ""}
            </button>
          </form>
          <span className="stat text-xs text-muted w-24 shrink-0">
            {rangeLabel(block.start_min, block.duration_min)}
          </span>
          <span className={`text-sm flex-1 ${block.done ? "line-through text-muted" : ""}`}>
            {block.title}
          </span>
          <form action={deleteBlockAction}>
            <input type="hidden" name="id" value={block.id} />
            <button
              type="submit"
              className="text-muted hover:text-danger text-xs px-1 opacity-0 group-hover:opacity-100"
              title="Delete"
            >
              ✕
            </button>
          </form>
        </div>
        {/* move / resize */}
        <details className="text-xs mt-1">
          <summary className="cursor-pointer text-muted hover:text-text">move / resize</summary>
          <form action={updateBlockAction} className="flex items-end gap-2 mt-1">
            <input type="hidden" name="id" value={block.id} />
            <label>
              <span className="text-muted">Start</span>
              <input
                type="time"
                name="start"
                defaultValue={minToHHMM(block.start_min)}
                className="input mt-1 w-auto"
              />
            </label>
            <label>
              <span className="text-muted">Mins</span>
              <select name="duration" defaultValue={block.duration_min} className="select mt-1 w-auto">
                {DURATIONS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn btn-accent text-xs h-[37px]">
              Save
            </button>
          </form>
        </details>
      </div>
    </div>
  );
}

// The home-page day planner: time-blocks for today. "Auto-plan" fills open
// slots with your open tasks (Critical earliest); blocks are then movable and
// resizable (semi-automatic). Google Calendar sync is a future phase.
export default function DayPlanner({
  blocks,
  unscheduled,
}: {
  blocks: TimeBlock[];
  unscheduled: { id: string; title: string; priority: number }[];
}) {
  const addRef = useRef<HTMLFormElement>(null);

  return (
    <div className="panel p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Today&apos;s plan
        </h3>
        <form action={autoPlanDayAction}>
          <button type="submit" className="btn btn-accent text-xs">
            ⚡ Auto-plan
          </button>
        </form>
      </div>

      {blocks.length === 0 ? (
        <p className="text-xs text-muted">
          Nothing scheduled. Hit <span className="text-accent">Auto-plan</span> to time-block your
          open tasks, or add a block below.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {blocks.map((b) => (
            <BlockRow key={b.id} block={b} />
          ))}
        </div>
      )}

      {/* Unscheduled tasks → one-tap schedule */}
      {unscheduled.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="text-xs uppercase tracking-wide text-muted">Unscheduled</div>
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((t) => (
              <form key={t.id} action={scheduleTaskAction}>
                <input type="hidden" name="task_id" value={t.id} />
                <button
                  type="submit"
                  className="chip hover:border-accent-dim"
                  title="Schedule at next free slot"
                >
                  {t.priority === 1 ? "🔴 " : ""}
                  {t.title} +
                </button>
              </form>
            ))}
          </div>
        </div>
      ) : null}

      {/* Manual add */}
      <form
        ref={addRef}
        action={async (fd) => {
          await addBlockAction(fd);
          addRef.current?.reset();
        }}
        className="flex items-end gap-2 flex-wrap border-t border-border pt-3"
      >
        <label className="flex-1 min-w-[140px]">
          <span className="text-xs text-muted">Block</span>
          <input name="title" required placeholder="Deep work…" className="input mt-1" />
        </label>
        <label>
          <span className="text-xs text-muted">Start</span>
          <input type="time" name="start" defaultValue="09:00" className="input mt-1 w-auto" />
        </label>
        <label>
          <span className="text-xs text-muted">Mins</span>
          <select name="duration" defaultValue={30} className="select mt-1 w-auto">
            {DURATIONS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-accent h-[37px]">
          + Add
        </button>
      </form>
    </div>
  );
}
