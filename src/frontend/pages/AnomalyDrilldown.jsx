import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ComposedChart, Line, Bar, BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine, ReferenceArea, Cell, Legend,
} from "recharts";
import { getBusinessData } from "../../services/api/dataService";
import { computeScores } from "../../services/logic/scoringService";
import { forecastCashFlow, computeProposedEmi, gstVsBankSeries } from "../../services/logic/forecastService";
import AssistantPanel from "../components/AssistantPanel";
import { scoreAnomalies } from "../../services/logic/mlService";

function fmt(n) {
  const abs = Math.abs(n);
  if (abs >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

function SectionCard({ title, badge, badgeColor, children }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-6 py-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide">{title}</h2>
        {badge && (
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${badgeColor}`}>{badge}</span>
        )}
      </div>
      {children}
    </div>
  );
}

export default function AnomalyDrilldown() {
  const { id } = useParams();
  const data = getBusinessData(id);
  const [mlResult, setMlResult] = useState(null);

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    setMlResult(null);
    scoreAnomalies(data).then((r) => { if (!cancelled) setMlResult(r); });
    return () => { cancelled = true; };
  }, [id]);

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <p className="text-gray-600 font-semibold">No data available for this application.</p>
        <Link to="/" className="text-blue-700 text-sm font-bold">← Back to queue</Link>
      </div>
    );
  }

  const { business, gst, bank } = data;
  const { credibilityScore, anomalies } = computeScores(data);

  // UPI concentration
  const upiData = bank.upi_counterparties.map((c) => ({ name: c.name, pct: c.inflow_pct }));
  const topUpiPct = Math.max(...upiData.map((c) => c.pct));
  const upiFlagged = topUpiPct > 60;

  // GST vs bank — average monthly divergence (annual totals can coincidentally agree)
  const gstBank = gstVsBankSeries(gst, bank);
  const mismatchPct = (gst.monthly_turnover.reduce((s, m, i) => {
    const credits = bank.monthly_transactions[i]?.credits ?? 0;
    return s + Math.abs(credits - m.sales) / m.sales;
  }, 0) / gst.monthly_turnover.length) * 100;
  const gstFlagged = mismatchPct > 30;

  // Revenue spike
  const salesSeries = gst.monthly_turnover.map((m) => ({
    month: m.month.slice(5),
    Sales: Math.round(m.sales / 1000),
  }));
  const sales = gst.monthly_turnover.map((m) => m.sales);
  const spikeRatio = (sales.slice(-6).reduce((a, b) => a + b, 0) / 6) /
    (sales.slice(0, 6).reduce((a, b) => a + b, 0) / 6);
  const spikeFlagged = spikeRatio > 2.5;

  // Cash-flow forecast + EMI overlay
  const { history, forecast } = forecastCashFlow(bank.monthly_transactions);
  const proposedEmi = computeProposedEmi(business.loan_amount_requested);
  const existingEmi = data.credit_bureau.total_emi_per_month || 0;
  const totalEmi = proposedEmi + existingEmi;
  const chartData = [
    ...history.map((h) => ({ month: h.month.slice(5), Actual: Math.round(h.net / 1000) })),
    ...forecast.map((f) => ({ month: f.month.slice(5), Forecast: Math.round(f.net / 1000) })),
  ];
  // join the two lines at the last actual point
  chartData[history.length - 1].Forecast = chartData[history.length - 1].Actual;
  const avgForecastNet = forecast.reduce((s, f) => s + f.net, 0) / forecast.length;
  const emiCovered = avgForecastNet > totalEmi;

  const okBadge = "bg-green-100 text-green-800";
  const flagBadge = "bg-red-100 text-red-700";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={`/card/${id}`} className="text-blue-700 hover:text-blue-900 text-sm font-bold mr-1">←</Link>
          <div className="w-8 h-8 bg-blue-700 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">IDBI</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 leading-tight">{business.name} — Evidence & Forecast</p>
            <p className="text-xs text-gray-400 leading-tight">
              <Link to="/" className="hover:text-blue-700">Work Queue</Link> /{" "}
              <Link to={`/card/${id}`} className="hover:text-blue-700">Health Card</Link> / Drill-Down
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Credibility</p>
          <p className={`text-lg font-bold ${credibilityScore >= 75 ? "text-green-700" : credibilityScore >= 50 ? "text-amber-600" : "text-red-600"}`}>
            {credibilityScore}/100
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {/* Anomaly summary */}
        <div className={`rounded-lg border px-5 py-3 ${anomalies.length ? "bg-red-50 border-red-300" : "bg-green-50 border-green-300"}`}>
          <p className={`text-sm font-semibold ${anomalies.length ? "text-red-800" : "text-green-800"}`}>
            {anomalies.length
              ? `${anomalies.length} anomalies detected — supporting evidence below.`
              : "No anomalies detected — evidence charts below confirm data consistency."}
          </p>
        </div>

        {/* ML anomaly signal (mock Isolation Forest) */}
        <SectionCard
          title="Model Anomaly Signal — Per Month"
          badge={mlResult ? `${mlResult.flagged_months.length} months flagged` : "Scoring…"}
          badgeColor={mlResult && mlResult.flagged_months.length > 0 ? flagBadge : okBadge}
        >
          {!mlResult ? (
            <p className="text-xs text-gray-400">Running anomaly model…</p>
          ) : (
            <>
              <p className="text-xs text-gray-500 mb-3">
                Each bar is the anomaly score (0–1) the model assigns to that month across sales,
                cash flow and GST/bank divergence. Months above the 0.5 line are flagged.
              </p>
              <ResponsiveContainer width="100%" height={140}>
                <BarChart data={mlResult.points.map((p) => ({ month: p.month.slice(5), score: p.anomaly_score }))} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} />
                  <YAxis domain={[0, 1]} tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(v) => [v, "Anomaly score"]} contentStyle={{ fontSize: 12 }} />
                  <ReferenceLine y={0.5} stroke="#dc2626" strokeDasharray="4 3" />
                  <Bar dataKey="score" radius={[3, 3, 0, 0]}>
                    {mlResult.points.map((p, i) => (
                      <Cell key={i} fill={p.anomaly_score >= 0.5 ? "#dc2626" : "#93c5fd"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <p className="text-xs text-gray-400 mt-2">
                Model: {mlResult.model} ({mlResult.version}) — mocked; the Phase 6 Python service replaces this behind the same API.
              </p>
            </>
          )}
        </SectionCard>

        {/* 1. UPI concentration */}
        <SectionCard
          title="UPI Inflow Concentration"
          badge={upiFlagged ? "FLAGGED — Round-Tripping Risk" : "Normal"}
          badgeColor={upiFlagged ? flagBadge : okBadge}
        >
          <p className="text-xs text-gray-500 mb-3">
            {upiFlagged
              ? `A single counterparty contributes ${topUpiPct.toFixed(1)}% of all UPI inflows. Healthy businesses show a diversified customer base; this pattern suggests money circulating back from one source.`
              : "Inflows are well diversified across counterparties — consistent with genuine trade activity."}
          </p>
          <ResponsiveContainer width="100%" height={40 * upiData.length + 20}>
            <BarChart data={upiData} layout="vertical" margin={{ left: 10, right: 40 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: "#9ca3af" }} unit="%" />
              <YAxis type="category" dataKey="name" width={190} tick={{ fontSize: 11, fill: "#4b5563" }} />
              <Tooltip formatter={(v) => [`${v}%`, "Share of inflows"]} contentStyle={{ fontSize: 12 }} />
              <Bar dataKey="pct" radius={[0, 4, 4, 0]} label={{ position: "right", fontSize: 11, formatter: (v) => `${v}%` }}>
                {upiData.map((c, i) => (
                  <Cell key={i} fill={c.pct > 60 ? "#dc2626" : "#3b82f6"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </SectionCard>

        {/* 2. GST vs Bank reconciliation */}
        <SectionCard
          title="GST Turnover vs Bank Credits Reconciliation"
          badge={gstFlagged ? `FLAGGED — ${mismatchPct.toFixed(0)}% Divergence` : "Reconciles"}
          badgeColor={gstFlagged ? flagBadge : okBadge}
        >
          <p className="text-xs text-gray-500 mb-3">
            {gstFlagged
              ? `Declared GST sales and actual bank credits diverge by an average of ${mismatchPct.toFixed(0)}% per month. Sales declared to GST are not landing in the bank account month-to-month — or vice versa.`
              : `Declared GST sales track bank credits closely each month (avg divergence ${mismatchPct.toFixed(0)}%) — the books agree with the bank.`}
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <ComposedChart data={gstBank} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [`₹${v}K`]} contentStyle={{ fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="GST Sales" stroke="#7c3aed" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Bank Credits" stroke="#0891b2" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </SectionCard>

        {/* 3. Revenue spike timeline */}
        <SectionCard
          title="Pre-Application Activity Pattern"
          badge={spikeFlagged ? `FLAGGED — ${spikeRatio.toFixed(1)}× Spike` : "Normal Growth"}
          badgeColor={spikeFlagged ? flagBadge : okBadge}
        >
          <p className="text-xs text-gray-500 mb-3">
            {spikeFlagged
              ? `Average revenue in the 6 months before application is ${spikeRatio.toFixed(1)}× the prior 6 months (highlighted region). Sudden ramps right before a loan application are a classic dressing-up pattern.`
              : "Revenue growth is gradual and organic — no suspicious ramp before the application."}
          </p>
          <ResponsiveContainer width="100%" height={180}>
            <ComposedChart data={salesSeries} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [`₹${v}K`, "Sales"]} contentStyle={{ fontSize: 12 }} />
              {spikeFlagged && (
                <ReferenceArea
                  x1={salesSeries[6].month}
                  x2={salesSeries[11].month}
                  fill="#dc2626"
                  fillOpacity={0.07}
                  label={{ value: "Pre-application window", position: "insideTop", fontSize: 10, fill: "#dc2626" }}
                />
              )}
              <Line type="monotone" dataKey="Sales" stroke={spikeFlagged ? "#dc2626" : "#16a34a"} strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </SectionCard>

        {/* 4. Cash-flow forecast with EMI overlay */}
        <SectionCard
          title="6-Month Cash-Flow Forecast vs Proposed EMI"
          badge={emiCovered ? "EMI Covered" : "EMI NOT Covered"}
          badgeColor={emiCovered ? okBadge : flagBadge}
        >
          <p className="text-xs text-gray-500 mb-3">
            Net monthly surplus (credits − debits), projected 6 months forward by linear trend.
            Proposed EMI for {fmt(business.loan_amount_requested)} over 5 yrs @ 11%:{" "}
            <span className="font-bold text-gray-700">{fmt(proposedEmi)}/mo</span>
            {existingEmi > 0 && <> (+ existing {fmt(existingEmi)}/mo = <span className="font-bold text-gray-700">{fmt(totalEmi)}/mo</span> total)</>}.
            Forecast average surplus: <span className={`font-bold ${emiCovered ? "text-green-700" : "text-red-600"}`}>{fmt(Math.round(avgForecastNet))}/mo</span>.
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <ComposedChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
              <Tooltip formatter={(v) => [`₹${v}K`]} contentStyle={{ fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="Actual" stroke="#2563eb" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Forecast" stroke="#2563eb" strokeWidth={2} strokeDasharray="6 4" dot={false} />
              <ReferenceLine
                y={Math.round(totalEmi / 1000)}
                stroke="#dc2626"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                label={{ value: `Total EMI ₹${Math.round(totalEmi / 1000)}K/mo`, position: "insideTopRight", fontSize: 10, fill: "#dc2626" }}
              />
            </ComposedChart>
          </ResponsiveContainer>
          <p className="text-xs text-gray-400 mt-2">
            Forecast is a linear-trend stub; an ARIMA/Prophet model replaces this in a later phase.
          </p>
        </SectionCard>

        <p className="text-xs text-gray-400 text-center pb-4">
          Evidence computed from mocked GST, Account Aggregator and UPI data. For demonstration use only.
        </p>
      </main>
      <AssistantPanel data={data} />
    </div>
  );
}
