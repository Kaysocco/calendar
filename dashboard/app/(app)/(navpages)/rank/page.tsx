import {
  ensureSeason,
  settleDays,
  getEvents,
  getRankRewards,
} from "@/lib/data";
import {
  RANKS,
  rankProgress,
  toRoman,
  SUB_TIERS,
  SUB_TIER_XP,
} from "@/lib/rank";
import { seasonXp, daysLeftInSeason } from "@/lib/season";
import {
  PENALTY_GOAL,
  PENALTY_TASK,
  TASK_XP,
  GOAL_XP,
} from "@/lib/config";
import { setRankRewardAction } from "@/lib/actions";

export const dynamic = "force-dynamic";

export default async function RankPage() {
  await settleDays();
  const season = await ensureSeason();
  const [events, rewards] = await Promise.all([getEvents(), getRankRewards()]);

  const xp = seasonXp(events, season);
  const rp = rankProgress(xp);
  const daysLeft = daysLeftInSeason();
  const rewardFor = (key: string) =>
    rewards.find((r) => r.rank_key === key)?.reward ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold">Rank progression</h1>
        <div className="text-sm text-muted">
          Season resets in <span className="text-text font-semibold">{daysLeft}d</span>
        </div>
      </div>

      {/* Current standing */}
      <div className="panel p-5 flex items-center gap-4">
        <span className="text-5xl leading-none">{rp.icon}</span>
        <div className="flex-1">
          <div className="text-2xl font-bold text-accent">{rp.label}</div>
          <div className="text-xs text-muted mt-0.5">
            {rp.xp.toLocaleString()} season XP ·{" "}
            {rp.prestige
              ? `${rp.tierSpan - rp.intoTier} XP to ${rp.rank.title} ${toRoman(rp.subTier + 1)}`
              : `${rp.tierSpan - rp.intoTier} XP to next tier`}
          </div>
          <div className="h-2 rounded-full bg-border/40 overflow-hidden mt-2 max-w-md">
            <div className="h-full rounded-full bg-accent" style={{ width: `${rp.pct}%` }} />
          </div>
        </div>
      </div>

      {/* The ladder */}
      <div className="grid md:grid-cols-3 gap-4">
        {RANKS.map((rank) => {
          const isCurrent = rank.key === rp.rank.key;
          return (
            <div
              key={rank.key}
              className={`panel p-4 flex flex-col gap-3 ${
                isCurrent ? "border-accent-dim" : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-2xl">{rank.icon}</span>
                <div>
                  <div className="font-bold">{rank.title}</div>
                  <div className="text-xs text-muted">
                    from {rank.min.toLocaleString()} XP
                    {rank.prestige ? " · prestige ∞" : ""}
                  </div>
                </div>
              </div>

              <ul className="flex flex-col gap-1">
                {Array.from({ length: SUB_TIERS }, (_, i) => i + 1).map((tier) => {
                  const tierXp = rank.min + (tier - 1) * SUB_TIER_XP;
                  const here = isCurrent && rp.subTier === tier;
                  return (
                    <li
                      key={tier}
                      className={`flex justify-between text-xs ${
                        here ? "text-accent font-semibold" : "text-muted"
                      }`}
                    >
                      <span>
                        {here ? "▸ " : ""}
                        {rank.title} {toRoman(tier)}
                      </span>
                      <span className="stat">{tierXp.toLocaleString()}</span>
                    </li>
                  );
                })}
                {rank.prestige ? (
                  <li
                    className={`flex justify-between text-xs ${
                      isCurrent && rp.subTier > SUB_TIERS ? "text-accent font-semibold" : "text-muted"
                    }`}
                  >
                    <span>
                      {isCurrent && rp.subTier > SUB_TIERS ? `▸ ${rp.label}` : `${rank.title} VI+`}
                    </span>
                    <span className="stat">∞</span>
                  </li>
                ) : null}
              </ul>

              <form action={setRankRewardAction} className="flex flex-col gap-1 mt-1">
                <input type="hidden" name="rank_key" value={rank.key} />
                <span className="text-xs text-muted">🎁 Reward for reaching {rank.title}</span>
                <textarea
                  name="reward"
                  defaultValue={rewardFor(rank.key)}
                  rows={2}
                  placeholder="e.g. buy the good coffee setup…"
                  className="textarea"
                />
                <button type="submit" className="btn text-xs self-start">
                  Save reward
                </button>
              </form>
            </div>
          );
        })}
      </div>

      <div className="panel p-5 flex flex-col gap-3 text-sm">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          How ranking works
        </h3>
        <ul className="flex flex-col gap-1.5 text-muted text-xs leading-relaxed">
          <li>
            • Each named rank spans {SUB_TIERS} sub-tiers of {SUB_TIER_XP} XP. Commander keeps
            climbing past V forever — chase the highest star.
          </li>
          <li>
            • <span className="text-accent">Rewards:</span> Critical task done +{TASK_XP[1]} ·
            High +{TASK_XP[2]} · daily goal hit +{GOAL_XP.daily} · weekly +{GOAL_XP.weekly} ·
            monthly +{GOAL_XP.monthly}.
          </li>
          <li>
            • <span className="text-danger">Penalties (from Operator up):</span> a missed daily
            goal costs {PENALTY_GOAL.operator}/{PENALTY_GOAL.commander} (Operator/Commander); an
            unfinished Critical task costs {PENALTY_TASK.operator}/{PENALTY_TASK.commander}. Recruit
            gets grace. Enough misses can demote you.
          </li>
          <li>
            • <span className="text-warn">Seasons reset monthly:</span> Commander → Operator,
            Operator → Recruit, Recruit holds. You re-earn your standing each month.
          </li>
        </ul>
      </div>
    </div>
  );
}
