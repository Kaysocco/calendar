import { ContentItem, ContentStatus } from "@/lib/types";
import { setContentStatusAction, deleteContentAction } from "@/lib/actions";
import DeleteButton from "./DeleteButton";

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

// Move targets for each column (the buttons shown on a card).
const MOVES: Record<ContentStatus, { to: ContentStatus; label: string }[]> = {
  idea: [{ to: "in_production", label: "Start →" }],
  in_production: [
    { to: "idea", label: "← Back" },
    { to: "done", label: "Done ✓" },
  ],
  done: [{ to: "in_production", label: "← Reopen" }],
};

export default function ContentCard({ item }: { item: ContentItem }) {
  const age = daysSince(item.created_at);
  // Flag ideas that have been sitting untouched (the "graveyard" signal).
  const stale = item.status === "idea" && age >= 7;
  return (
    <div className="panel p-3 flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm">{item.title}</span>
        <form action={deleteContentAction}>
          <input type="hidden" name="id" value={item.id} />
          <DeleteButton label="✕" />
        </form>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="chip">{item.platform}</span>
        <span className="chip">{item.format}</span>
        <span className={`text-xs ${stale ? "text-danger" : "text-muted"}`}>
          {item.status === "done" && item.published_at
            ? `shipped ${daysSince(item.published_at)}d ago`
            : age === 0
            ? "today"
            : `${age}d old${stale ? " ⚠" : ""}`}
        </span>
      </div>
      <div className="flex gap-1.5">
        {MOVES[item.status].map((m) => (
          <form key={m.to} action={setContentStatusAction}>
            <input type="hidden" name="id" value={item.id} />
            <input type="hidden" name="status" value={m.to} />
            <button
              type="submit"
              className={`btn text-xs ${m.to === "done" ? "btn-accent" : ""}`}
            >
              {m.label}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}
