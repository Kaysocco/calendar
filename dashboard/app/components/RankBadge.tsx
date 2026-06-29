import Link from "next/link";
import { RankProgress, toRoman } from "@/lib/rank";

// Rank display with the badge logo, sub-tier, and progress within the current
// sub-tier. Clickable → /rank for the full progression + rewards.
export default function RankBadge({
  rp,
  daysLeft,
}: {
  rp: RankProgress;
  daysLeft: number;
}) {
  return (
    <Link
      href="/rank"
      className="panel p-5 flex flex-col gap-3 hover:border-accent-dim transition-colors"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-3xl leading-none">{rp.icon}</span>
          <div>
            <div className="text-xs uppercase tracking-wide text-muted">Rank</div>
            <div className="text-2xl font-bold text-accent">{rp.label}</div>
          </div>
        </div>
        <div className="text-right">
          <div className="stat text-2xl font-bold">{rp.xp.toLocaleString()}</div>
          <div className="text-xs text-muted">season XP</div>
        </div>
      </div>
      <div>
        <div className="h-2.5 rounded-full bg-border/40 overflow-hidden">
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${rp.pct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted mt-1">
          <span>
            {rp.prestige
              ? `${rp.tierSpan - rp.intoTier} XP to ${rp.rank.title} ${toRoman(
                  rp.subTier + 1
                )}`
              : `${rp.tierSpan - rp.intoTier} XP to next tier`}
          </span>
          <span>Season ends in {daysLeft}d →</span>
        </div>
      </div>
    </Link>
  );
}
