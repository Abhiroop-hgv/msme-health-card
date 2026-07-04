export default function CredibilityBanner({ score, anomalies }) {
  const clean = anomalies.length === 0;

  if (clean) {
    return (
      <div className="flex items-start gap-3 px-5 py-4 rounded-lg bg-green-50 border border-green-300">
        <span className="text-green-600 text-xl mt-0.5">✓</span>
        <div>
          <p className="font-semibold text-green-800">Data appears credible</p>
          <p className="text-sm text-green-700 mt-0.5">
            No significant anomalies detected across GST, bank, and UPI data sources.
          </p>
        </div>
      </div>
    );
  }

  const isHigh = score < 50;

  return (
    <div className={`rounded-lg border-2 px-5 py-4 ${isHigh ? "bg-red-50 border-red-500" : "bg-amber-50 border-amber-400"}`}>
      <div className="flex items-start gap-3">
        <span className={`text-xl mt-0.5 ${isHigh ? "text-red-600" : "text-amber-600"}`}>⚠</span>
        <div className="flex-1">
          <p className={`font-bold text-base ${isHigh ? "text-red-800" : "text-amber-800"}`}>
            {isHigh ? "HIGH CREDIBILITY RISK — Possible Fraud Indicators" : "Data Credibility Concerns Detected"}
          </p>
          <p className={`text-sm mt-1 mb-3 ${isHigh ? "text-red-700" : "text-amber-700"}`}>
            The following anomalies were automatically detected. Manual verification required before proceeding.
          </p>
          <ul className="space-y-1.5">
            {anomalies.map((a, i) => (
              <li key={i} className={`flex items-start gap-2 text-sm ${isHigh ? "text-red-700" : "text-amber-700"}`}>
                <span className="shrink-0 font-bold">•</span>
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
