import { Contact, STAGES } from "@/lib/types";
import {
  setStageAction,
  updateContactAction,
  deleteContactAction,
} from "@/lib/actions";
import DeleteButton from "./DeleteButton";

function daysSince(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
}

const PLATFORM_LABEL: Record<string, string> = {
  instagram: "IG",
  x: "X",
  linkedin: "LinkedIn",
  email: "Email",
  other: "Other",
};

// One prospect. Stage buttons advance/move the contact (each move logs an event
// that drives XP + the funnel). The <details> panel edits the rest.
export default function ContactCard({ contact }: { contact: Contact }) {
  const inStage = daysSince(contact.stage_at);
  return (
    <div className="panel p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-semibold">{contact.name}</div>
          <div className="flex items-center gap-2 mt-1">
            <span className="chip">{PLATFORM_LABEL[contact.platform] ?? contact.platform}</span>
            <span className="text-xs text-muted">
              {inStage === 0 ? "today" : `${inStage}d in stage`}
            </span>
            {contact.value > 0 ? (
              <span className="chip text-accent">${contact.value.toLocaleString()}</span>
            ) : null}
          </div>
        </div>
        <form action={deleteContactAction}>
          <input type="hidden" name="id" value={contact.id} />
          <DeleteButton />
        </form>
      </div>

      {contact.next_action ? (
        <div className="text-xs text-warn">▶ {contact.next_action}</div>
      ) : null}
      {contact.notes ? (
        <p className="text-xs text-muted whitespace-pre-wrap">{contact.notes}</p>
      ) : null}

      {/* Stage controls: one form, several submit buttons. */}
      <form action={setStageAction} className="flex flex-wrap gap-1.5">
        <input type="hidden" name="id" value={contact.id} />
        {STAGES.map((s) => {
          const active = contact.stage === s.key;
          return (
            <button
              key={s.key}
              type="submit"
              name="stage"
              value={s.key}
              disabled={active}
              className={`btn text-xs ${
                active
                  ? s.key === "closed_lost"
                    ? "!bg-danger/20 !border-danger/50 !text-danger cursor-default"
                    : "btn-accent cursor-default"
                  : ""
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </form>

      <details className="text-xs">
        <summary className="cursor-pointer text-muted hover:text-text">Edit</summary>
        <form action={updateContactAction} className="flex flex-col gap-2 mt-2">
          <input type="hidden" name="id" value={contact.id} />
          <input name="name" defaultValue={contact.name} className="input" placeholder="Name" />
          <select name="platform" defaultValue={contact.platform} className="select">
            <option value="instagram">Instagram</option>
            <option value="x">X</option>
            <option value="linkedin">LinkedIn</option>
            <option value="email">Email</option>
            <option value="other">Other</option>
          </select>
          <input
            name="next_action"
            defaultValue={contact.next_action}
            className="input"
            placeholder="Next action (e.g. follow up Fri)"
          />
          <textarea
            name="notes"
            defaultValue={contact.notes}
            className="textarea"
            rows={2}
            placeholder="Notes"
          />
          <input
            name="value"
            type="number"
            defaultValue={contact.value || ""}
            className="input"
            placeholder="Deal value ($)"
          />
          <button type="submit" className="btn btn-accent self-start">
            Save
          </button>
        </form>
      </details>
    </div>
  );
}
