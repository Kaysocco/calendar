import { getContentItems } from "@/lib/data";
import { ContentStatus } from "@/lib/types";
import AddContentForm from "@/app/components/AddContentForm";
import ContentCard from "@/app/components/ContentCard";

export const dynamic = "force-dynamic";

const COLUMNS: { key: ContentStatus; label: string }[] = [
  { key: "idea", label: "Ideas" },
  { key: "in_production", label: "In Production" },
  { key: "done", label: "Done" },
];

export default async function ContentPage() {
  const items = await getContentItems();
  const ideas = items.filter((i) => i.status === "idea");
  const stuck = ideas.filter(
    (i) => Date.now() - new Date(i.created_at).getTime() >= 7 * 86400000
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold">Content Pipeline</h1>
        <div className="text-sm text-muted">
          {stuck > 0 ? (
            <span className="text-danger">
              {stuck} idea{stuck === 1 ? "" : "s"} stuck 7+ days
            </span>
          ) : (
            <span>Pipeline is moving.</span>
          )}
        </div>
      </div>

      <AddContentForm />

      <div className="panel p-4 text-xs text-muted">
        📊 Content performance (views · likes · reach) will appear here once social
        analytics are connected. Not wired up yet.
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => {
          const colItems = items.filter((i) => i.status === col.key);
          return (
            <section key={col.key} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                  {col.label}
                </h2>
                <span className="chip">{colItems.length}</span>
              </div>
              {colItems.length === 0 ? (
                <div className="panel p-4 text-xs text-muted">Empty</div>
              ) : (
                colItems.map((i) => <ContentCard key={i.id} item={i} />)
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
