"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export interface FinancePoint {
  label: string;
  revenue: number;
  expenses: number;
  net: number;
  cash: number;
}

// Trend of revenue / expenses / net over the recorded months.
export default function FinanceChart({ data }: { data: FinancePoint[] }) {
  if (data.length === 0) {
    return (
      <div className="panel p-5 text-xs text-muted">
        No finance data yet. Add a month below to see the trend.
      </div>
    );
  }
  return (
    <div className="panel p-5" style={{ height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#232a24" />
          <XAxis dataKey="label" stroke="#8a948c" fontSize={11} />
          <YAxis stroke="#8a948c" fontSize={11} />
          <Tooltip
            contentStyle={{
              background: "#0e120f",
              border: "1px solid #232a24",
              borderRadius: 10,
              fontSize: 12,
            }}
            formatter={(v) => `$${Number(v).toLocaleString()}`}
          />
          <Line type="monotone" dataKey="revenue" stroke="#3ddc84" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="expenses" stroke="#f4624b" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="net" stroke="#e8b341" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
