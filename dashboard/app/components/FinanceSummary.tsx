"use client";

import { useSyncExternalStore } from "react";
import FinanceChart, { FinancePoint } from "./FinanceChart";

const STORAGE_KEY = "os.finance.reveal";
const REVEAL_EVENT = "os-finance-reveal";

// Read the reveal preference from localStorage via an external store so the
// initial server render stays blurred (getServerSnapshot = false) and hydration
// matches, then flips to the saved value on the client without a setState-in-effect.
function subscribe(cb: () => void) {
  window.addEventListener(REVEAL_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(REVEAL_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
function getSnapshot() {
  return localStorage.getItem(STORAGE_KEY) === "1";
}
function getServerSnapshot() {
  return false;
}

function Money({ value, reveal }: { value: number; reveal: boolean }) {
  return (
    <span
      className={`stat text-2xl font-bold mt-1 block transition-[filter] ${
        reveal ? "" : "blur-sm select-none"
      }`}
    >
      ${value.toLocaleString()}
    </span>
  );
}

// Home finance block. Numbers are blurred by default; the eye reveals them and
// the choice is remembered in localStorage.
export default function FinanceSummary({
  net,
  revenue,
  expenses,
  cash,
  points,
}: {
  net: number;
  revenue: number;
  expenses: number;
  cash: number;
  points: FinancePoint[];
}) {
  const reveal = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function toggle() {
    localStorage.setItem(STORAGE_KEY, reveal ? "0" : "1");
    window.dispatchEvent(new Event(REVEAL_EVENT));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted">
          Finance
        </h3>
        <button
          onClick={toggle}
          className="text-muted hover:text-text text-sm px-2 py-1"
          title={reveal ? "Hide numbers" : "Reveal numbers"}
          aria-label={reveal ? "Hide numbers" : "Reveal numbers"}
        >
          {reveal ? "🙈 Hide" : "👁 Reveal"}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Net (month)</div>
          <Money value={net} reveal={reveal} />
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Revenue</div>
          <Money value={revenue} reveal={reveal} />
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Expenses</div>
          <Money value={expenses} reveal={reveal} />
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Cash</div>
          <Money value={cash} reveal={reveal} />
        </div>
      </div>

      <div className={`transition-[filter] ${reveal ? "" : "blur-sm select-none"}`}>
        <FinanceChart data={points} />
      </div>
    </div>
  );
}
