"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { FINANCE_CATEGORIES, FinanceKind, FinanceLog } from "@/lib/types";
import { DayFinancePoint, DealRevenue } from "@/lib/finance";
import { addFinanceLogAction, deleteFinanceLogAction } from "@/lib/actions";
import FinanceChart, { FinancePoint } from "./FinanceChart";
import type { WiseBalance } from "@/lib/wise";

const STORAGE_KEY = "os.finance.reveal";
const REVEAL_EVENT = "os-finance-reveal";

// Persisted reveal preference (blur money by default; remember the choice).
function subscribe(cb: () => void) {
  window.addEventListener(REVEAL_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(REVEAL_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const getSnapshot = () => localStorage.getItem(STORAGE_KEY) === "1";
const getServerSnapshot = () => false;

function money(n: number) {
  return `$${Math.round(n).toLocaleString()}`;
}

function wiseFmt(amount: number, currency: string) {
  return `${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
}


export interface FinanceWidgetData {
  revenue: number;
  expenses: number;
  net: number;
  dealRevenue: number;
  manualRevenue: number;
  points: DayFinancePoint[];
  deals: DealRevenue[];
  logs: FinanceLog[]; // manual logs, this month
  monthLabel: string;
  needsMigration: boolean; // finance_logs table not created yet
  wiseBalances?: WiseBalance[];
}

export default function FinanceWidget(props: FinanceWidgetData) {
  const reveal = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [open, setOpen] = useState(false);

  function toggleReveal(e: React.MouseEvent) {
    e.stopPropagation();
    localStorage.setItem(STORAGE_KEY, reveal ? "0" : "1");
    window.dispatchEvent(new Event(REVEAL_EVENT));
  }

  const blur = reveal ? "" : "blur-sm select-none";
  const netTone = props.net >= 0 ? "text-accent" : "text-danger";

  return (
    <>
      {/* Compact card */}
      <button
        onClick={() => setOpen(true)}
        className="panel p-5 flex flex-col gap-3 h-full text-left hover:border-accent-dim transition-colors w-full"
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-widest text-muted font-semibold">
            Finance · {props.monthLabel}
          </span>
          <span
            onClick={toggleReveal}
            className="text-muted hover:text-text text-xs"
            title={reveal ? "Hide" : "Reveal"}
          >
            {reveal ? "🙈" : "👁"}
          </span>
        </div>

        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] uppercase tracking-wide text-muted">Net this month</span>
          <span className={`stat text-2xl font-bold ${netTone} ${blur}`}>
            {money(props.net)}
          </span>
        </div>

        <div className="flex gap-4 text-xs">
          <div>
            <div className="text-muted">Revenue</div>
            <div className={`stat text-accent font-semibold ${blur}`}>{money(props.revenue)}</div>
          </div>
          <div>
            <div className="text-muted">Expenses</div>
            <div className={`stat text-danger font-semibold ${blur}`}>{money(props.expenses)}</div>
          </div>
        </div>

        {props.wiseBalances && props.wiseBalances.length > 0 && (
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] uppercase tracking-wide text-muted">Wise</span>
            <div className={`flex flex-wrap gap-x-3 gap-y-0.5 text-xs stat ${blur}`}>
              {props.wiseBalances.map((b) => (
                <span key={b.currency} className="text-text">
                  {wiseFmt(b.amount, b.currency)}
                </span>
              ))}
            </div>
          </div>
        )}

        <span className="text-[10px] text-muted mt-auto">Click to expand →</span>
      </button>

      {open ? (
        <FinanceModal {...props} reveal={reveal} blur={blur} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

function FinanceModal({
  points,
  deals,
  logs,
  revenue,
  expenses,
  net,
  dealRevenue,
  manualRevenue,
  monthLabel,
  needsMigration,
  wiseBalances,
  blur,
  onClose,
}: FinanceWidgetData & { reveal: boolean; blur: string; onClose: () => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const [kind, setKind] = useState<FinanceKind>("expense");
  const formRef = useRef<HTMLFormElement>(null);

  const chartData: FinancePoint[] = points.map((p) => ({
    label: p.label,
    revenue: p.revenue,
    expenses: p.expenses,
    net: p.net,
    cash: 0,
  }));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center overflow-y-auto p-4 md:p-8"
      onClick={onClose}
    >
      <div
        className="panel w-full max-w-5xl flex flex-col gap-5 p-6 my-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Finance · {monthLabel}</h2>
            <p className="text-xs text-muted mt-0.5">
              Deal revenue {money(dealRevenue)} · manual income {money(manualRevenue)}
            </p>
          </div>
          <button onClick={onClose} className="btn text-sm" title="Close">
            ✕ Close
          </button>
        </div>

        {needsMigration ? (
          <div className="panel p-3 text-xs text-warn border-warn/40">
            ⚠️ The <span className="stat">finance_logs</span> table isn&apos;t created yet. Manual
            logging is disabled until you run the migration in Supabase. Deal revenue below still
            works.
          </div>
        ) : null}

        {/* KPIs */}
        <div className="grid grid-cols-3 gap-3">
          <div className="panel p-4">
            <div className="text-[10px] uppercase tracking-wide text-muted">Revenue</div>
            <div className={`stat text-2xl font-bold text-accent ${blur}`}>{money(revenue)}</div>
          </div>
          <div className="panel p-4">
            <div className="text-[10px] uppercase tracking-wide text-muted">Expenses</div>
            <div className={`stat text-2xl font-bold text-danger ${blur}`}>{money(expenses)}</div>
          </div>
          <div className="panel p-4">
            <div className="text-[10px] uppercase tracking-wide text-muted">Net</div>
            <div
              className={`stat text-2xl font-bold ${net >= 0 ? "text-accent" : "text-danger"} ${blur}`}
            >
              {money(net)}
            </div>
          </div>
        </div>

        {/* Daily trend */}
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">
            Daily trend — this month
          </h3>
          <div className={blur}>
            <FinanceChart data={chartData} />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Clients closed this month */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Clients closed ({deals.length})
            </h3>
            {deals.length === 0 ? (
              <p className="text-xs text-muted">
                No deals closed this month. Close a deal in the CRM (with a value) and it lands here.
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {deals.map((d) => (
                  <div key={d.id} className="flex items-center justify-between text-sm">
                    <span className="truncate">{d.name}</span>
                    <span className={`stat text-accent font-semibold shrink-0 ${blur}`}>
                      {money(d.value)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Manual ledger */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Manual logs ({logs.length})
            </h3>
            {logs.length === 0 ? (
              <p className="text-xs text-muted">No manual entries this month.</p>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                {logs.map((l) => (
                  <div key={l.id} className="flex items-center justify-between gap-2 text-sm group">
                    <div className="min-w-0">
                      <span className="truncate">{l.note || l.category}</span>
                      <span className="chip ml-2">{l.category}</span>
                      <span className="text-muted text-[10px] ml-1">
                        {l.occurred_on.slice(5)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`stat font-semibold ${
                          l.kind === "revenue" ? "text-accent" : "text-danger"
                        } ${blur}`}
                      >
                        {l.kind === "revenue" ? "+" : "−"}
                        {money(l.amount)}
                      </span>
                      <form action={deleteFinanceLogAction}>
                        <input type="hidden" name="id" value={l.id} />
                        <button
                          className="text-muted hover:text-danger text-xs opacity-0 group-hover:opacity-100"
                          title="Delete"
                        >
                          ✕
                        </button>
                      </form>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Wise accounts */}
        {wiseBalances && wiseBalances.length > 0 && (
          <div className="border-t border-border pt-4 flex flex-col gap-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Wise accounts
            </h3>
            <div className="flex flex-wrap gap-2">
              {wiseBalances.map((b) => (
                <div key={b.currency} className="panel px-3 py-2 flex flex-col gap-0.5">
                  <span className="text-[10px] uppercase tracking-widest text-muted">{b.currency}</span>
                  <span className={`stat font-semibold text-sm ${blur}`}>
                    {wiseFmt(b.amount, b.currency)}
                  </span>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* Add manual log */}
        <form
          ref={formRef}
          action={async (fd) => {
            await addFinanceLogAction(fd);
            formRef.current?.reset();
            setKind("expense");
          }}
          className="border-t border-border pt-4 grid grid-cols-2 md:grid-cols-6 gap-2 items-end"
        >
          <label className="col-span-1">
            <span className="text-[10px] text-muted">Type</span>
            <select
              name="kind"
              value={kind}
              onChange={(e) => setKind(e.target.value as FinanceKind)}
              className="select mt-1"
            >
              <option value="expense">Expense</option>
              <option value="revenue">Revenue</option>
            </select>
          </label>
          <label className="col-span-1">
            <span className="text-[10px] text-muted">Amount</span>
            <input
              name="amount"
              type="number"
              min="0"
              step="0.01"
              required
              placeholder="0"
              className="input mt-1"
            />
          </label>
          <label className="col-span-1">
            <span className="text-[10px] text-muted">Category</span>
            <select
              key={kind}
              name="category"
              className="select mt-1"
              defaultValue={FINANCE_CATEGORIES[kind][0]}
            >
              {FINANCE_CATEGORIES[kind].map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="col-span-2 md:col-span-1">
            <span className="text-[10px] text-muted">Date</span>
            <input type="date" name="occurred_on" defaultValue={today} className="input mt-1" />
          </label>
          <label className="col-span-2 md:col-span-1">
            <span className="text-[10px] text-muted">Reason</span>
            <input name="note" placeholder="e.g. groceries" className="input mt-1" />
          </label>
          <button
            type="submit"
            disabled={needsMigration}
            className="btn btn-accent h-[37px] col-span-2 md:col-span-1 disabled:opacity-40"
          >
            + Log
          </button>
        </form>
      </div>
    </div>
  );
}
