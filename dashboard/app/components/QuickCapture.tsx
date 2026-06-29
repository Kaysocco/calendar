"use client";

import { useRef, useState } from "react";
import { STAGES } from "@/lib/types";
import {
  setStageAction,
  upsertFinanceAction,
  addJournalAction,
} from "@/lib/actions";
import AddContentForm from "./AddContentForm";

type Tab = "update" | "content" | "finance" | "journal";

const TABS: { key: Tab; label: string }[] = [
  { key: "update", label: "Contact" },
  { key: "content", label: "Content" },
  { key: "finance", label: "Finance" },
  { key: "journal", label: "Journal" },
];

export default function QuickCapture({
  contacts,
}: {
  contacts: { id: string; name: string; stage: string }[];
}) {
  const [tab, setTab] = useState<Tab>("update");
  const [pendingWon, setPendingWon] = useState(false);
  const [wonValue, setWonValue] = useState("");
  const financeRef = useRef<HTMLFormElement>(null);
  const journalRef = useRef<HTMLFormElement>(null);
  const contactFormRef = useRef<HTMLFormElement>(null);
  const thisMonth = new Date().toISOString().slice(0, 7);

  function resetWon() {
    setPendingWon(false);
    setWonValue("");
  }

  return (
    <div className="panel p-4 flex flex-col gap-3 h-full">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h3 className="text-[10px] uppercase tracking-widest text-muted font-semibold">
          Quick Capture
        </h3>
        <div className="flex gap-1 flex-wrap">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); resetWon(); }}
              className={`btn text-xs ${tab === t.key ? "btn-accent" : ""}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {tab === "update" ? (
        contacts.length === 0 ? (
          <p className="text-xs text-muted">
            No open contacts yet — add one from the CRM page.
          </p>
        ) : (
          <form ref={contactFormRef} action={setStageAction} className="flex flex-col gap-2">
            <label>
              <span className="text-xs text-muted">Contact</span>
              <select
                name="id"
                className="select mt-1"
                defaultValue={contacts[0].id}
                onChange={resetWon}
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({STAGES.find((s) => s.key === c.stage)?.short ?? c.stage})
                  </option>
                ))}
              </select>
            </label>

            {/* Hidden value field — populated when closing won */}
            <input type="hidden" name="value" value={wonValue} />

            {pendingWon ? (
              <div className="flex flex-col gap-2">
                <label>
                  <span className="text-xs text-muted">Deal value ($)</span>
                  <input
                    autoFocus
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 1500"
                    value={wonValue}
                    onChange={(e) => setWonValue(e.target.value)}
                    className="input mt-1"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    name="stage"
                    value="closed_won"
                    className="btn btn-accent text-xs flex-1"
                  >
                    Confirm Won {wonValue ? `· $${Number(wonValue).toLocaleString()}` : ""}
                  </button>
                  <button
                    type="button"
                    onClick={resetWon}
                    className="btn text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {STAGES.map((s) =>
                  s.key === "closed_won" ? (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setPendingWon(true)}
                      className="btn text-xs btn-accent"
                    >
                      {s.label}
                    </button>
                  ) : (
                    <button
                      key={s.key}
                      type="submit"
                      name="stage"
                      value={s.key}
                      className={`btn text-xs ${s.key === "closed_lost" ? "btn-danger" : ""}`}
                    >
                      {s.label}
                    </button>
                  )
                )}
              </div>
            )}

            <p className="text-xs text-muted">
              Moving a contact logs the matching event (and its XP).
            </p>
          </form>
        )
      ) : null}

      {tab === "content" ? <AddContentForm /> : null}

      {tab === "finance" ? (
        <form
          ref={financeRef}
          action={async (fd) => {
            await upsertFinanceAction(fd);
          }}
          className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end"
        >
          <label className="col-span-2 md:col-span-1">
            <span className="text-xs text-muted">Month</span>
            <input
              type="month"
              name="month"
              defaultValue={thisMonth}
              className="input mt-1"
              required
            />
          </label>
          <label>
            <span className="text-xs text-muted">Revenue</span>
            <input type="number" name="revenue" placeholder="0" className="input mt-1" />
          </label>
          <label>
            <span className="text-xs text-muted">Expenses</span>
            <input type="number" name="expenses" placeholder="0" className="input mt-1" />
          </label>
          <label>
            <span className="text-xs text-muted">Cash</span>
            <input type="number" name="cash" placeholder="0" className="input mt-1" />
          </label>
          <button type="submit" className="btn btn-accent h-[37px]">
            Save month
          </button>
        </form>
      ) : null}

      {tab === "journal" ? (
        <form
          ref={journalRef}
          action={async (fd) => {
            await addJournalAction(fd);
            journalRef.current?.reset();
          }}
          className="flex flex-col gap-2"
        >
          <textarea
            name="content"
            required
            rows={3}
            placeholder="A thought, a reflection… (synced to your second brain, 0 XP)"
            className="textarea"
          />
          <button type="submit" className="btn btn-accent self-start">
            Save thought
          </button>
        </form>
      ) : null}
    </div>
  );
}
