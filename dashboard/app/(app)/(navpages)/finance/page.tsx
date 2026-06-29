import { getFinance } from "@/lib/data";
import { upsertFinanceAction } from "@/lib/actions";
import FinanceChart, { FinancePoint } from "@/app/components/FinanceChart";

export const dynamic = "force-dynamic";

function monthLabel(month: string): string {
  const d = new Date(month);
  return d.toLocaleDateString(undefined, { month: "short", year: "2-digit" });
}

export default async function FinancePage() {
  const entries = await getFinance();
  const last6 = entries.slice(-6);

  const points: FinancePoint[] = last6.map((e) => ({
    label: monthLabel(e.month),
    revenue: e.revenue,
    expenses: e.expenses,
    net: e.revenue - e.expenses,
    cash: e.cash,
  }));

  const latest = entries[entries.length - 1];
  const net = latest ? latest.revenue - latest.expenses : 0;
  const thisMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold">Finance</h1>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Net (latest)</div>
          <div className={`stat text-2xl font-bold mt-1 ${net >= 0 ? "text-accent" : "text-danger"}`}>
            ${net.toLocaleString()}
          </div>
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Revenue</div>
          <div className="stat text-2xl font-bold mt-1">
            ${(latest?.revenue ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Expenses</div>
          <div className="stat text-2xl font-bold mt-1">
            ${(latest?.expenses ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="panel p-4">
          <div className="text-xs uppercase tracking-wide text-muted">Cash</div>
          <div className="stat text-2xl font-bold mt-1">
            ${(latest?.cash ?? 0).toLocaleString()}
          </div>
        </div>
      </div>

      <FinanceChart data={points} />

      <form
        action={upsertFinanceAction}
        className="panel p-5 grid grid-cols-2 md:grid-cols-5 gap-3 items-end"
      >
        <label className="col-span-2 md:col-span-1">
          <span className="text-xs text-muted">Month</span>
          <input type="month" name="month" defaultValue={thisMonth} className="input mt-1" required />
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
          <span className="text-xs text-muted">Cash on hand</span>
          <input type="number" name="cash" placeholder="0" className="input mt-1" />
        </label>
        <button type="submit" className="btn btn-accent h-[37px]">
          Save month
        </button>
      </form>
      <p className="text-xs text-muted -mt-3">
        Saving the same month again updates it. Start by logging this month, then
        check in once a week — the point is exposure, not precision.
      </p>
    </div>
  );
}
