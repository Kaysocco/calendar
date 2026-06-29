import { GoalItem } from "./Goals";

// Dark card showing daily goals — sits in the top-left slot of the home grid.
export default function DailyGoals({ items }: { items: GoalItem[] }) {
  const daily = items.filter((i) => i.goal.horizon === "daily");

  return (
    <div className="rounded-2xl p-5 flex flex-col gap-4 h-full border border-accent/20 bg-[#0a140d]">
      <div className="text-[10px] uppercase tracking-widest text-accent/70 font-semibold">
        Today&apos;s Goals
      </div>

      {daily.length === 0 ? (
        <p className="text-xs text-muted flex-1 flex items-center">
          No daily goals yet — add one in the Goals section below.
        </p>
      ) : (
        <div className="flex flex-col gap-4 flex-1">
          {daily.map(({ goal, state }) => (
            <div key={goal.id} className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-medium ${state.met ? "text-accent" : "text-text"}`}>
                  {state.met ? "✓ " : ""}
                  {goal.title}
                </span>
                <span className="stat text-xs text-muted shrink-0">
                  {state.current}/{state.target}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    state.met ? "bg-accent" : "bg-accent/50"
                  }`}
                  style={{ width: `${state.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {daily.length > 0 ? (
        <div className="text-[10px] text-muted">
          {daily.filter((i) => i.state.met).length}/{daily.length} complete
        </div>
      ) : null}
    </div>
  );
}
