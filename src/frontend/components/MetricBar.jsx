function barColor(score) {
  if (score >= 70) return "bg-green-500";
  if (score >= 45) return "bg-amber-400";
  return "bg-red-500";
}

const METRIC_LABELS = {
  revenueStability: "Revenue Stability",
  cashFlow: "Cash Flow",
  growthTrajectory: "Growth Trajectory",
  profitability: "Profitability",
  compliance: "Compliance",
  debtCapacity: "Debt Capacity",
};

const METRIC_DESCRIPTIONS = {
  revenueStability: "Consistency of monthly revenue",
  cashFlow: "Inflow/outflow health & bounce count",
  growthTrajectory: "Revenue trend over 12 months",
  profitability: "Estimated gross margin",
  compliance: "GST filing timeliness & status",
  debtCapacity: "Repayment headroom vs income",
};

export default function MetricBar({ metricKey, score }) {
  return (
    <div className="mb-4">
      <div className="flex justify-between items-baseline mb-1">
        <div>
          <span className="text-sm font-semibold text-gray-800">{METRIC_LABELS[metricKey]}</span>
          <span className="ml-2 text-xs text-gray-400">{METRIC_DESCRIPTIONS[metricKey]}</span>
        </div>
        <span className="text-sm font-bold text-gray-700 ml-4 shrink-0">{score}</span>
      </div>
      <div className="h-2.5 w-full bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${barColor(score)}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
