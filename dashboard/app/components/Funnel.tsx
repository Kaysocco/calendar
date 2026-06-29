import { STAGES } from "@/lib/types";
import { FunnelStep } from "@/lib/rank";

const STAGE_LABEL: Record<string, string> = Object.fromEntries(
  STAGES.map((s) => [s.key, s.label])
);

// Renders the conversion funnel: count per stage + step-to-step conversion %.
// Bars are scaled to the top-of-funnel count so the drop-off is visible.
export default function Funnel({
  steps,
  title,
}: {
  steps: FunnelStep[];
  title: string;
}) {
  const top = steps[0]?.count ?? 0;
  return (
    <div className="panel p-5">
      <h3 className="text-sm font-semibold text-muted uppercase tracking-wide mb-4">
        {title}
      </h3>
      <div className="flex flex-col gap-3">
        {steps.map((s) => {
          const width = top === 0 ? 0 : Math.round((s.count / top) * 100);
          return (
            <div key={s.stage}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-text">{STAGE_LABEL[s.stage]}</span>
                <span className="flex items-center gap-2">
                  <span className="stat font-semibold">{s.count}</span>
                  {s.rateFromPrev !== null ? (
                    <span
                      className={`chip ${
                        s.rateFromPrev >= 30
                          ? "text-accent"
                          : s.rateFromPrev > 0
                          ? "text-warn"
                          : "text-danger"
                      }`}
                    >
                      {s.rateFromPrev}%
                    </span>
                  ) : null}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-border/40 overflow-hidden">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
      {top === 0 ? (
        <p className="text-muted text-xs mt-4">
          No data yet. Log a Loom to start the funnel.
        </p>
      ) : null}
    </div>
  );
}
