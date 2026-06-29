"use client";

import { useRef, useState } from "react";
import { Goal, Horizon } from "@/lib/types";
import { GoalState, HORIZON_LABEL } from "@/lib/goals";
import {
  addGoalAction,
  bumpGoalAction,
  toggleGoalAction,
  deleteGoalAction,
} from "@/lib/actions";

export interface GoalItem {
  goal: Goal;
  state: GoalState;
}

const METRICS: { value: string; label: string }[] = [
  { value: "", label: "Manual (I'll track it)" },
  { value: "dm_sent", label: "Looms sent" },
  { value: "replied", label: "Replies" },
  { value: "call_booked", label: "Calls booked" },
  { value: "closed_won", label: "Deals won" },
  { value: "content_created", label: "Ideas captured" },
  { value: "content_published", label: "Content shipped" },
];

// Color scheme per horizon
const HORIZON_STYLE: Record<
  Horizon,
  { active: string; bar: string; dot: string; badge: string }
> = {
  monthly: {
    active: "text-amber-400 border-amber-400/60 bg-amber-400/10",
    bar: "bg-amber-400",
    dot: "bg-amber-400",
    badge: "text-amber-400",
  },
  weekly: {
    active: "text-blue-400 border-blue-400/60 bg-blue-400/10",
    bar: "bg-blue-400",
    dot: "bg-blue-400",
    badge: "text-blue-400",
  },
  daily: {
    active: "text-accent border-accent/60 bg-accent/10",
    bar: "bg-accent",
    dot: "bg-accent",
    badge: "text-accent",
  },
};

const HORIZONS_ORDER: Horizon[] = ["monthly", "weekly", "daily"];

function GoalRow({
  item,
  style,
}: {
  item: GoalItem;
  style: (typeof HORIZON_STYLE)[Horizon];
}) {
  const { goal, state } = item;
  const auto = !!goal.metric;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2 group">
        <span className={`text-sm ${state.met ? style.badge : ""}`}>
          {state.met ? "✓ " : ""}
          {goal.title}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="stat text-xs text-muted">
            {state.current}/{state.target}
          </span>
          {!auto ? (
            <>
              <form action={bumpGoalAction}>
                <input type="hidden" name="id" value={goal.id} />
                <input type="hidden" name="delta" value="-1" />
                <button className="btn text-xs px-2 py-0.5" title="−1">−</button>
              </form>
              <form action={bumpGoalAction}>
                <input type="hidden" name="id" value={goal.id} />
                <input type="hidden" name="delta" value="1" />
                <button className="btn text-xs px-2 py-0.5" title="+1">+</button>
              </form>
              <form action={toggleGoalAction}>
                <input type="hidden" name="id" value={goal.id} />
                <input type="hidden" name="done" value={(!goal.done).toString()} />
                <button className="btn text-xs px-2 py-0.5" title="Toggle done">
                  {goal.done ? "↺" : "✓"}
                </button>
              </form>
            </>
          ) : null}
          <form action={deleteGoalAction}>
            <input type="hidden" name="id" value={goal.id} />
            <button
              className="text-muted hover:text-danger text-xs px-1 opacity-0 group-hover:opacity-100 transition-opacity"
              title="Delete"
            >
              ✕
            </button>
          </form>
        </div>
      </div>
      <div className="h-1.5 rounded-full bg-border/40 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            state.met ? style.bar : style.bar + "/60"
          }`}
          style={{ width: `${state.pct}%` }}
        />
      </div>
    </div>
  );
}

export default function Goals({ items }: { items: GoalItem[] }) {
  const [horizon, setHorizon] = useState<Horizon>("monthly");
  const [visible, setVisible] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const style = HORIZON_STYLE[horizon];

  function switchHorizon(h: Horizon) {
    if (h === horizon) return;
    setVisible(false);
    setShowAdd(false);
    setTimeout(() => {
      setHorizon(h);
      setVisible(true);
    }, 200);
  }

  const filtered = items.filter((i) => i.goal.horizon === horizon);

  return (
    <div className="panel p-5 flex flex-col gap-4">
      {/* Header: horizon toggle + add button */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-1">
          {HORIZONS_ORDER.map((h) => {
            const s = HORIZON_STYLE[h];
            const active = h === horizon;
            return (
              <button
                key={h}
                onClick={() => switchHorizon(h)}
                className={`btn text-xs transition-all duration-200 ${
                  active ? s.active + " border font-semibold" : ""
                }`}
              >
                {HORIZON_LABEL[h]}
              </button>
            );
          })}
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className={`btn text-xs ${showAdd ? "btn-accent" : ""}`}
          title={`Add ${horizon} goal`}
        >
          {showAdd ? "✕" : "+"}
        </button>
      </div>

      {/* Inline add form (shown for active horizon) */}
      {showAdd ? (
        <form
          ref={formRef}
          action={async (fd) => {
            await addGoalAction(fd);
            formRef.current?.reset();
            setShowAdd(false);
          }}
          className="flex items-end gap-2 flex-wrap border border-border/50 rounded-xl p-3 bg-border/10"
        >
          <input type="hidden" name="horizon" value={horizon} />
          <input
            name="title"
            required
            placeholder={`New ${horizon} goal…`}
            className="input flex-1 min-w-[140px]"
          />
          <select name="metric" defaultValue="" className="select w-auto">
            {METRICS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <input
            name="target"
            type="number"
            min="1"
            defaultValue="1"
            className="input w-20"
            title="Target"
          />
          <button type="submit" className="btn btn-accent h-[37px]">
            Add
          </button>
        </form>
      ) : null}

      {/* Goals list with fade transition between horizons */}
      <div
        className="flex flex-col gap-3 transition-opacity duration-200"
        style={{ opacity: visible ? 1 : 0 }}
      >
        {filtered.length === 0 ? (
          <p className="text-xs text-muted">
            No {horizon} goals yet.{" "}
            <button
              onClick={() => setShowAdd(true)}
              className="text-accent hover:underline"
            >
              Add one →
            </button>
          </p>
        ) : (
          filtered.map((i) => <GoalRow key={i.goal.id} item={i} style={style} />)
        )}
      </div>
    </div>
  );
}
