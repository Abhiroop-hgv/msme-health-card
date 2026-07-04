import { useParams, useNavigate, Link } from "react-router-dom";
import { BUSINESSES, getBusinessData } from "../../services/api/dataService";
import { computeScores } from "../../services/logic/scoringService";
import ScoreRing from "../components/ScoreRing";
import MetricBar from "../components/MetricBar";
import CredibilityBanner from "../components/CredibilityBanner";
import TrendChart from "../components/TrendChart";
import AssistantPanel from "../components/AssistantPanel";

const METRIC_ORDER = ["revenueStability", "cashFlow", "growthTrajectory", "profitability", "compliance", "debtCapacity"];

function verdict(healthScore, credibilityScore, anomalies) {
  if (credibilityScore < 50)
    return "⚠ Data credibility is critically low — do not rely on the health score without manual verification.";
  if (healthScore >= 70 && credibilityScore >= 75)
    return "✓ Business appears financially healthy with credible supporting data. Recommended for further appraisal.";
  if (healthScore >= 70 && credibilityScore < 75)
    return "⚠ Health metrics look positive, but data credibility concerns reduce confidence in this assessment.";
  if (healthScore >= 45)
    return "Business shows moderate financial health; some risk areas warrant closer review.";
  return "Business exhibits weak financial health indicators — high credit risk.";
}

function fmt(n) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${n}`;
}

export default function HealthCard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const selectedId = id ?? "BIZ001";
  const data = getBusinessData(selectedId);

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <p className="text-gray-600 font-semibold">No health card available for this application.</p>
        <Link to="/" className="text-blue-700 text-sm font-bold">← Back to queue</Link>
      </div>
    );
  }

  const { healthScore, credibilityScore, metrics, anomalies } = computeScores(data);
  const { business, gst, bank, credit_bureau } = data;
  const v = verdict(healthScore, credibilityScore, anomalies);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-blue-700 hover:text-blue-900 text-sm font-bold mr-1">←</Link>
          <div className="w-8 h-8 bg-blue-700 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">IDBI</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 leading-tight">MSME Financial Health</p>
            <p className="text-xs text-gray-400 leading-tight">
              <Link to="/" className="hover:text-blue-700">Work Queue</Link> / Health Card
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-500 font-medium">Business:</label>
          <select
            className="text-sm border border-gray-300 rounded-md px-3 py-1.5 bg-white text-gray-800 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={selectedId}
            onChange={(e) => navigate(`/card/${e.target.value}`)}
          >
            {BUSINESSES.map((b) => (
              <option key={b.id} value={b.id}>{b.label}</option>
            ))}
          </select>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {/* Business meta */}
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold text-gray-900">{business.name}</h1>
              <div className="flex flex-wrap gap-x-5 gap-y-1 mt-1">
                <span className="text-xs text-gray-500">GSTIN: <span className="font-mono text-gray-700">{business.gstin}</span></span>
                <span className="text-xs text-gray-500">Sector: <span className="text-gray-700">{business.sector}</span></span>
                <span className="text-xs text-gray-500">Type: <span className="text-gray-700">{business.type}</span></span>
                <span className="text-xs text-gray-500">Vintage: <span className="text-gray-700">{business.vintage_years} yrs</span></span>
                <span className="text-xs text-gray-500">City: <span className="text-gray-700">{business.city}</span></span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-400 uppercase tracking-wide">Loan Requested</p>
              <p className="text-xl font-bold text-blue-700">{fmt(business.loan_amount_requested)}</p>
            </div>
          </div>
        </div>

        {/* Dual scores */}
        <div className="grid grid-cols-2 gap-4">
          <ScoreRing score={healthScore} title="Financial Health Score" type="health" />
          <ScoreRing score={credibilityScore} title="Data Credibility Score" type="credibility" />
        </div>

        {/* Verdict */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg px-5 py-3">
          <p className="text-sm font-semibold text-blue-900">{v}</p>
        </div>

        {/* Credibility Banner */}
        <CredibilityBanner score={credibilityScore} anomalies={anomalies} />
        <div className="flex justify-between items-center -mt-2">
          <div className="flex gap-5">
            <Link
              to={`/card/${selectedId}/anomalies`}
              className="text-sm font-bold text-blue-700 hover:text-blue-900"
            >
              View Evidence & Cash-Flow Forecast →
            </Link>
            <Link
              to={`/card/${selectedId}/roadmap`}
              className="text-sm font-bold text-blue-700 hover:text-blue-900"
            >
              Borrower Improvement Roadmap →
            </Link>
          </div>
          <Link
            to={`/card/${selectedId}/decision`}
            className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-5 py-2 rounded-md transition-colors"
          >
            Proceed to Decision
          </Link>
        </div>

        {/* Metrics */}
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-5">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-4">6-Factor Health Breakdown</h2>
          {METRIC_ORDER.map((key) => (
            <MetricBar key={key} metricKey={key} score={metrics[key]} />
          ))}
        </div>

        {/* Trend chart + key facts */}
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2 bg-white rounded-xl border border-gray-200 px-6 py-5">
            <TrendChart monthlyTurnover={gst.monthly_turnover} />
          </div>
          <div className="bg-white rounded-xl border border-gray-200 px-5 py-5 flex flex-col gap-3">
            <p className="text-sm font-bold text-gray-500 uppercase tracking-wide">Key Facts</p>
            <FactRow label="GST Status" value={gst.status} highlight={gst.status === "ACTIVE" ? "green" : "red"} />
            <FactRow
              label="CIBIL Score"
              value={credit_bureau.cibil_available ? credit_bureau.score : "Not Available"}
              highlight={credit_bureau.cibil_available ? (credit_bureau.score >= 700 ? "green" : "amber") : "red"}
            />
            <FactRow label="Monthly EMI" value={credit_bureau.total_emi_per_month > 0 ? fmt(credit_bureau.total_emi_per_month) : "Nil"} />
            <FactRow
              label="Bank Bounces"
              value={`${bank.monthly_transactions.reduce((s, m) => s + m.bounces, 0)} (12m)`}
              highlight={bank.monthly_transactions.reduce((s, m) => s + m.bounces, 0) > 3 ? "red" : bank.monthly_transactions.reduce((s, m) => s + m.bounces, 0) > 0 ? "amber" : "green"}
            />
            <FactRow label="Bank" value={bank.bank_name} />
            <FactRow label="Top UPI Source" value={`${bank.upi_counterparties[0].name.split(" ").slice(0, 2).join(" ")} (${bank.upi_counterparties[0].inflow_pct}%)`} highlight={bank.upi_counterparties[0].inflow_pct > 60 ? "red" : "none"} />
          </div>
        </div>

        <p className="text-xs text-gray-400 text-center pb-4">
          Scores are computed from mocked data sources (GST · Account Aggregator · UPI · EPFO · Bureau). For demonstration use only.
        </p>
      </main>
      <AssistantPanel data={data} />
    </div>
  );
}

function FactRow({ label, value, highlight = "none" }) {
  const colors = {
    green: "text-green-700 font-semibold",
    amber: "text-amber-700 font-semibold",
    red: "text-red-700 font-semibold",
    none: "text-gray-800",
  };
  return (
    <div className="flex justify-between items-start gap-2 border-b border-gray-50 pb-2">
      <span className="text-xs text-gray-400">{label}</span>
      <span className={`text-xs text-right ${colors[highlight]}`}>{value}</span>
    </div>
  );
}
