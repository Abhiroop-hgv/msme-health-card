import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function TrendChart({ monthlyTurnover }) {
  const data = monthlyTurnover.map((m) => ({
    month: m.month.slice(5),
    Sales: Math.round(m.sales / 1000),
    Purchases: Math.round(m.purchases / 1000),
  }));

  return (
    <div>
      <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Monthly Turnover (₹ thousands)</p>
      <ResponsiveContainer width="100%" height={160}>
        <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="colorPurchases" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f97316" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#f97316" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} />
          <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ fontSize: 12, borderRadius: 6, border: "1px solid #e5e7eb" }}
            formatter={(v) => [`₹${v}K`]}
          />
          <Area type="monotone" dataKey="Sales" stroke="#3b82f6" strokeWidth={2} fill="url(#colorSales)" />
          <Area type="monotone" dataKey="Purchases" stroke="#f97316" strokeWidth={2} fill="url(#colorPurchases)" />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex gap-4 mt-1">
        <span className="flex items-center gap-1 text-xs text-gray-500"><span className="inline-block w-3 h-0.5 bg-blue-500 rounded"></span>Sales</span>
        <span className="flex items-center gap-1 text-xs text-gray-500"><span className="inline-block w-3 h-0.5 bg-orange-400 rounded"></span>Purchases</span>
      </div>
    </div>
  );
}
