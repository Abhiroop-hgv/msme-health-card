import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getBusinessData } from "../../services/api/dataService";
import {
  computeRecommendation, getDecision, saveDecision, clearDecision,
} from "../../services/logic/recommendationService";

const MIN_REASON_LENGTH = 30;

const VERDICT_STYLES = {
  APPROVE: { label: "Recommend Approval", cls: "bg-green-50 border-green-400 text-green-800", chip: "bg-green-600" },
  REFER: { label: "Refer for Senior Review", cls: "bg-amber-50 border-amber-400 text-amber-800", chip: "bg-amber-500" },
  DECLINE: { label: "Recommend Decline", cls: "bg-red-50 border-red-400 text-red-800", chip: "bg-red-600" },
};

const OFFICER_OPTIONS = [
  { value: "APPROVE", label: "Approve", desc: "Sanction the loan as requested" },
  { value: "REFER", label: "Refer", desc: "Escalate to senior credit committee" },
  { value: "DECLINE", label: "Decline", desc: "Reject this application" },
];

function fmt(n) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${(n / 1000).toFixed(0)}K`;
}

export default function DecisionScreen() {
  const { id } = useParams();
  const data = getBusinessData(id);
  const [choice, setChoice] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [recorded, setRecorded] = useState(() => getDecision(id));

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <p className="text-gray-600 font-semibold">No data available for this application.</p>
        <Link to="/" className="text-blue-700 text-sm font-bold">← Back to queue</Link>
      </div>
    );
  }

  const { business } = data;
  const rec = computeRecommendation(data);
  const recStyle = VERDICT_STYLES[rec.verdict];
  const isOverride = choice && choice !== rec.verdict;

  function handleSubmit(e) {
    e.preventDefault();
    if (!choice) {
      setError("Select a decision before submitting.");
      return;
    }
    const trimmed = reason.trim();
    if (trimmed.length < MIN_REASON_LENGTH) {
      setError(`A written justification of at least ${MIN_REASON_LENGTH} characters is mandatory — you are accountable for this decision.`);
      return;
    }
    const saved = saveDecision(id, {
      decision: choice,
      reason: trimmed,
      system_recommendation: rec.verdict,
      override: choice !== rec.verdict,
      officer: "R. Krishnan (Branch 0042)",
    });
    setRecorded(saved);
    setError("");
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={`/card/${id}`} className="text-blue-700 hover:text-blue-900 text-sm font-bold mr-1">←</Link>
          <div className="w-8 h-8 bg-blue-700 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">IDBI</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 leading-tight">{business.name} — Credit Decision</p>
            <p className="text-xs text-gray-400 leading-tight">
              <Link to="/" className="hover:text-blue-700">Work Queue</Link> /{" "}
              <Link to={`/card/${id}`} className="hover:text-blue-700">Health Card</Link> / Decision
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400 uppercase tracking-wide">Loan Requested</p>
          <p className="text-lg font-bold text-blue-700">{fmt(business.loan_amount_requested)}</p>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* System recommendation */}
        <div className={`rounded-xl border-2 px-6 py-5 ${recStyle.cls}`}>
          <div className="flex items-center gap-3 mb-3">
            <span className={`text-white text-xs font-bold px-3 py-1.5 rounded-full ${recStyle.chip}`}>
              SYSTEM RECOMMENDATION
            </span>
            <span className="font-bold text-lg">{recStyle.label}</span>
          </div>
          <ul className="space-y-1.5">
            {rec.reasons.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="shrink-0 font-bold">•</span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
          <div className="flex gap-4 mt-4 text-xs">
            <Link to={`/card/${id}`} className="font-bold underline">Health Card</Link>
            <Link to={`/card/${id}/anomalies`} className="font-bold underline">Evidence & Forecast</Link>
          </div>
        </div>

        {recorded ? (
          /* Recorded decision */
          <div className="bg-white rounded-xl border border-gray-200 px-6 py-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide">Decision Recorded</h2>
              <span className={`text-white text-xs font-bold px-3 py-1.5 rounded-full ${VERDICT_STYLES[recorded.decision].chip}`}>
                {recorded.decision}
              </span>
            </div>
            {recorded.override && (
              <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mb-3">
                ⚠ Officer override — system recommended {recorded.system_recommendation}.
              </p>
            )}
            <div className="space-y-2 text-sm">
              <p><span className="text-gray-400 text-xs uppercase">Officer:</span> <span className="text-gray-800">{recorded.officer}</span></p>
              <p><span className="text-gray-400 text-xs uppercase">Recorded:</span> <span className="text-gray-800">{new Date(recorded.recorded_at).toLocaleString()}</span></p>
              <div>
                <p className="text-gray-400 text-xs uppercase mb-1">Justification (audit trail):</p>
                <p className="text-gray-700 bg-gray-50 border border-gray-100 rounded-md px-4 py-3 text-sm">{recorded.reason}</p>
              </div>
            </div>
            <button
              onClick={() => { clearDecision(id); setRecorded(null); setChoice(""); setReason(""); }}
              className="mt-4 text-xs font-bold text-gray-400 hover:text-red-600"
            >
              Withdraw & re-decide
            </button>
          </div>
        ) : (
          /* Decision form */
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 px-6 py-5">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-1">Officer Decision</h2>
            <p className="text-xs text-gray-400 mb-4">
              The system only recommends — you decide, and your justification is stored in the audit trail.
            </p>

            <div className="grid grid-cols-3 gap-3 mb-4">
              {OFFICER_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`border-2 rounded-lg px-4 py-3 cursor-pointer transition-colors ${
                    choice === opt.value ? "border-blue-600 bg-blue-50" : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="decision"
                    value={opt.value}
                    checked={choice === opt.value}
                    onChange={() => { setChoice(opt.value); setError(""); }}
                    className="sr-only"
                  />
                  <p className="font-bold text-sm text-gray-800">{opt.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{opt.desc}</p>
                </label>
              ))}
            </div>

            {isOverride && (
              <p className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mb-3">
                ⚠ You are overriding the system recommendation ({rec.verdict}). Your justification must explain why.
              </p>
            )}

            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">
              Justification <span className="text-red-500">*</span>
              <span className="ml-2 font-normal text-gray-400 normal-case">(min {MIN_REASON_LENGTH} characters — mandatory for every decision)</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => { setReason(e.target.value); setError(""); }}
              rows={4}
              placeholder="State the specific factors behind your decision — scores, anomalies, forecast, and any offline verification you performed…"
              className="w-full border border-gray-300 rounded-md px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-300 mt-1">{reason.trim().length}/{MIN_REASON_LENGTH} characters</p>

            {error && <p className="text-sm font-semibold text-red-600 mt-2">{error}</p>}

            <button
              type="submit"
              className="mt-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-6 py-2.5 rounded-md transition-colors"
            >
              Record Decision
            </button>
          </form>
        )}

        <p className="text-xs text-gray-400 text-center pb-4">
          Decisions are stored locally for demonstration. In production this writes to the bank's loan origination system with a full audit log.
        </p>
      </main>
    </div>
  );
}
