import { FunnelStep } from "@/lib/rank";
import { STAGES } from "@/lib/types";

// Short stage labels ("Looms", "Replies", "Calls", "Won") from the single source.
const SHORT: Record<string, string> = Object.fromEntries(
  STAGES.map((s) => [s.key, s.short])
);

// Same thresholds the Funnel uses: green ≥30%, amber >0, red at 0.
function rateColor(pct: number): string {
  return pct >= 30 ? "var(--accent)" : pct > 0 ? "var(--warn)" : "var(--danger)";
}

// Compact last-30-days conversion: a radial ring for the headline close rate
// (Looms → Won) plus a 2×2 grid of the four stage counts with step-to-step
// conversion %. Replaces the old four-number StatsGrid — the point is conversion
// as a percentage, not raw daily volume. The full funnel below the fold is the
// detailed view.
export default function ConversionCard({
  steps,
  streak,
}: {
  steps: FunnelStep[];
  streak?: number;
}) {
  const byStage = Object.fromEntries(steps.map((s) => [s.stage, s]));
  const looms = byStage["dm_sent"]?.count ?? 0;
  const won = byStage["closed_won"]?.count ?? 0;
  const closeRate = looms === 0 ? 0 : Math.round((won / looms) * 100);

  // Ring geometry: a track circle + a foreground arc sized by stroke-dasharray.
  const R = 34;
  const C = 2 * Math.PI * R;
  const dash = (Math.min(100, closeRate) / 100) * C;
  const color = rateColor(closeRate);

  return (
    <div className="panel p-5 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between">
        <div className="text-[10px] uppercase tracking-widest text-muted font-semibold">
          Conversion · 30d
        </div>
        {typeof streak === "number" ? (
          <span className="chip" title="Prospecting streak">
            {streak}🔥
          </span>
        ) : null}
      </div>

      <div className="flex items-center gap-4">
        {/* Headline ring: close rate = Won / Looms */}
        <div className="relative shrink-0" style={{ width: 88, height: 88 }}>
          <svg width="88" height="88" viewBox="0 0 88 88" className="-rotate-90">
            <circle cx="44" cy="44" r={R} fill="none" stroke="var(--border)" strokeWidth="8" />
            <circle
              cx="44"
              cy="44"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${C}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="stat text-xl font-bold" style={{ color }}>
              {closeRate}%
            </span>
            <span className="text-[9px] uppercase tracking-wide text-muted">
              close
            </span>
          </div>
        </div>

        {/* Four stage counts + step conversion % */}
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 flex-1">
          {steps.map((s) => (
            <div key={s.stage} className="flex flex-col gap-0.5">
              <div className="text-[10px] uppercase tracking-wide text-muted">
                {SHORT[s.stage]}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="stat text-lg font-bold text-text">{s.count}</span>
                {s.rateFromPrev !== null ? (
                  <span
                    className="stat text-[10px]"
                    style={{ color: rateColor(s.rateFromPrev) }}
                    title="vs. previous stage"
                  >
                    {s.rateFromPrev}%
                  </span>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
