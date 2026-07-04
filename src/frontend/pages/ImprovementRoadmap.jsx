import { useParams, Link } from "react-router-dom";
import { getBusinessData } from "../../services/api/dataService";
import { buildRoadmap } from "../../services/logic/roadmapService";

const SEVERITY_STYLES = {
  1: { label: "High Priority", cls: "bg-red-100 text-red-700" },
  2: { label: "Recommended", cls: "bg-amber-100 text-amber-700" },
};

const CATEGORY_STYLES = {
  credibility: { label: "Trust & Records", border: "border-l-red-400" },
  health: { label: "Financial Health", border: "border-l-blue-400" },
};

export default function ImprovementRoadmap() {
  const { id } = useParams();
  const data = getBusinessData(id);

  if (!data) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-3">
        <p className="text-gray-600 font-semibold">No data available for this application.</p>
        <Link to="/" className="text-blue-700 text-sm font-bold">← Back to queue</Link>
      </div>
    );
  }

  const { business } = data;
  const { healthScore, credibilityScore, items } = buildRoadmap(data);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between print:hidden">
        <div className="flex items-center gap-3">
          <Link to={`/card/${id}`} className="text-blue-700 hover:text-blue-900 text-sm font-bold mr-1">←</Link>
          <div className="w-8 h-8 bg-blue-700 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">IDBI</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 leading-tight">{business.name} — Improvement Roadmap</p>
            <p className="text-xs text-gray-400 leading-tight">
              <Link to="/" className="hover:text-blue-700">Work Queue</Link> /{" "}
              <Link to={`/card/${id}`} className="hover:text-blue-700">Health Card</Link> / Roadmap
            </p>
          </div>
        </div>
        <button
          onClick={() => window.print()}
          className="text-sm font-semibold text-blue-700 border border-blue-300 hover:bg-blue-50 px-4 py-1.5 rounded-md"
        >
          Print / Share with borrower
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        {/* Borrower-facing intro */}
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-5">
          <h1 className="text-lg font-bold text-gray-900">Dear {business.name},</h1>
          <p className="text-sm text-gray-600 mt-2">
            This roadmap shows how your business looks to a lender today, and the practical
            steps that would make your next loan application stronger. None of this requires
            an accountant to start — most steps are habits, not expenses.
          </p>
          <div className="flex gap-6 mt-4">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Financial Health</p>
              <p className={`text-2xl font-bold ${healthScore >= 70 ? "text-green-700" : healthScore >= 45 ? "text-amber-600" : "text-red-600"}`}>{healthScore}/100</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Data Trust</p>
              <p className={`text-2xl font-bold ${credibilityScore >= 75 ? "text-green-700" : credibilityScore >= 50 ? "text-amber-600" : "text-red-600"}`}>{credibilityScore}/100</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Action Items</p>
              <p className="text-2xl font-bold text-blue-700">{items.length}</p>
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bg-green-50 border border-green-300 rounded-xl px-6 py-5">
            <p className="font-bold text-green-800">Your business profile is already strong. 🎉</p>
            <p className="text-sm text-green-700 mt-1">
              Keep filing GST on time, keep routing sales through the bank, and your
              credit profile will keep improving on its own.
            </p>
          </div>
        ) : (
          items.map((item, i) => {
            const sev = SEVERITY_STYLES[item.severity];
            const cat = CATEGORY_STYLES[item.category];
            return (
              <div key={i} className={`bg-white rounded-xl border border-gray-200 border-l-4 ${cat.border} px-6 py-5`}>
                <div className="flex items-start justify-between gap-3 mb-1">
                  <h2 className="font-bold text-gray-900">
                    <span className="text-gray-300 mr-2">{i + 1}.</span>{item.title}
                  </h2>
                  <div className="flex gap-2 shrink-0">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${sev.cls}`}>{sev.label}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mb-2">{cat.label}{item.currentScore !== undefined && <> · current score {item.currentScore}/100</>} · expected time: {item.timeline}</p>
                <p className="text-sm text-gray-600 italic mb-3">{item.why}</p>
                <ul className="space-y-1.5">
                  {item.actions.map((a, j) => (
                    <li key={j} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="text-blue-600 font-bold shrink-0">→</span>
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}

        <p className="text-xs text-gray-400 text-center pb-4">
          This roadmap is guidance, not a promise of loan approval. Scores recompute automatically as your data improves.
        </p>
      </main>
    </div>
  );
}
