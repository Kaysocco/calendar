import { getContacts, getEvents } from "@/lib/data";
import { funnel, withinDays, countToday } from "@/lib/rank";
import { STAGES, Stage } from "@/lib/types";
import Funnel from "@/app/components/Funnel";
import AddContactForm from "@/app/components/AddContactForm";
import ContactCard from "@/app/components/ContactCard";

export const dynamic = "force-dynamic";

// Active pipeline columns (closed/lost live in their own collapsed sections).
const ACTIVE: Stage[] = ["dm_sent", "replied", "call_booked"];

export default async function CrmPage() {
  const [contacts, events] = await Promise.all([getContacts(), getEvents()]);

  const funnel30 = funnel(withinDays(events, 30));
  const funnelAll = funnel(events);
  const dmsToday = countToday(events, "dm_sent");

  const byStage = (stage: Stage) => contacts.filter((c) => c.stage === stage);
  const won = byStage("closed_won");
  const lost = byStage("closed_lost");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold">Prospecting CRM</h1>
        <div className="text-sm text-muted">
          Looms sent today:{" "}
          <span className={`stat font-bold ${dmsToday > 0 ? "text-accent" : "text-danger"}`}>
            {dmsToday}
          </span>
        </div>
      </div>

      <AddContactForm />

      <div className="grid md:grid-cols-2 gap-4">
        <Funnel steps={funnel30} title="Conversion — last 30 days" />
        <Funnel steps={funnelAll} title="Conversion — all time" />
      </div>

      {/* Active pipeline */}
      <div className="grid md:grid-cols-3 gap-4">
        {ACTIVE.map((stage) => {
          const label = STAGES.find((s) => s.key === stage)!.label;
          const items = byStage(stage);
          return (
            <section key={stage} className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">
                  {label}
                </h2>
                <span className="chip">{items.length}</span>
              </div>
              {items.length === 0 ? (
                <div className="panel p-4 text-xs text-muted">Empty</div>
              ) : (
                items.map((c) => <ContactCard key={c.id} contact={c} />)
              )}
            </section>
          );
        })}
      </div>

      {/* Closed */}
      <div className="grid md:grid-cols-2 gap-4">
        <details className="panel p-4" open={won.length > 0}>
          <summary className="cursor-pointer text-sm font-semibold text-accent">
            Closed Won ({won.length})
          </summary>
          <div className="flex flex-col gap-3 mt-3">
            {won.length === 0 ? (
              <p className="text-xs text-muted">No wins yet — go get one.</p>
            ) : (
              won.map((c) => <ContactCard key={c.id} contact={c} />)
            )}
          </div>
        </details>
        <details className="panel p-4">
          <summary className="cursor-pointer text-sm font-semibold text-muted">
            Closed Lost ({lost.length})
          </summary>
          <div className="flex flex-col gap-3 mt-3">
            {lost.length === 0 ? (
              <p className="text-xs text-muted">None.</p>
            ) : (
              lost.map((c) => <ContactCard key={c.id} contact={c} />)
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
