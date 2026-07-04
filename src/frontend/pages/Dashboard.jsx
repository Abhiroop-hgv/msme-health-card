import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { WORK_QUEUE, findBusinessByPan } from "../../services/api/dataService";

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

function fmt(n) {
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${(n / 1000).toFixed(0)}K`;
}

const STATUS_STYLES = {
  READY_FOR_REVIEW: { label: "Ready for Review", cls: "bg-green-100 text-green-800" },
  DATA_PULL_IN_PROGRESS: { label: "Data Pull In Progress", cls: "bg-gray-100 text-gray-500" },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [pan, setPan] = useState("");
  const [error, setError] = useState("");

  function handlePanSubmit(e) {
    e.preventDefault();
    const value = pan.trim().toUpperCase();
    if (!PAN_REGEX.test(value)) {
      setError("Invalid PAN format. Expected: 5 letters, 4 digits, 1 letter (e.g. AABCL1234M).");
      return;
    }
    const match = findBusinessByPan(value);
    if (!match) {
      setError("No application found for this PAN in the current queue.");
      return;
    }
    navigate(`/card/${match.id}`);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-700 rounded-md flex items-center justify-center">
            <span className="text-white font-bold text-xs">IDBI</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-800 leading-tight">MSME Financial Health</p>
            <p className="text-xs text-gray-400 leading-tight">Officer Assessment Tool</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm font-semibold text-gray-700">R. Krishnan</p>
          <p className="text-xs text-gray-400">Credit Officer · Branch 0042</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-6 space-y-5">
        {/* PAN lookup */}
        <div className="bg-white rounded-xl border border-gray-200 px-6 py-5">
          <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide mb-3">New Assessment — PAN Lookup</h2>
          <form onSubmit={handlePanSubmit} className="flex gap-3 items-start">
            <div className="flex-1 max-w-sm">
              <input
                type="text"
                value={pan}
                onChange={(e) => { setPan(e.target.value.toUpperCase()); setError(""); }}
                placeholder="Enter business PAN (e.g. AABCL1234M)"
                maxLength={10}
                className="w-full border border-gray-300 rounded-md px-4 py-2 text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {error && <p className="text-xs text-red-600 mt-1.5">{error}</p>}
            </div>
            <button
              type="submit"
              className="bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold px-5 py-2 rounded-md transition-colors"
            >
              Fetch Health Card
            </button>
          </form>
          <p className="text-xs text-gray-400 mt-2">
            Pulls GST, bank (Account Aggregator), UPI, EPFO and bureau data for the given PAN.
          </p>
        </div>

        {/* Work queue */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wide">Pending Applications</h2>
            <span className="text-xs text-gray-400">{WORK_QUEUE.length} in queue</span>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-gray-400 uppercase tracking-wide border-b border-gray-100">
                <th className="px-6 py-3 font-semibold">Business</th>
                <th className="px-4 py-3 font-semibold">PAN</th>
                <th className="px-4 py-3 font-semibold">Amount</th>
                <th className="px-4 py-3 font-semibold">Applied On</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-6 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {WORK_QUEUE.map((app) => {
                const ready = app.status === "READY_FOR_REVIEW";
                const status = STATUS_STYLES[app.status];
                return (
                  <tr
                    key={app.id}
                    className={`border-b border-gray-50 ${ready ? "hover:bg-blue-50 cursor-pointer" : "opacity-60"}`}
                    onClick={() => ready && navigate(`/card/${app.id}`)}
                  >
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-gray-800">{app.name}</p>
                      <p className="text-xs text-gray-400">{app.sector} · {app.city}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-gray-600">{app.pan}</td>
                    <td className="px-4 py-3.5 font-semibold text-gray-800">{fmt(app.amount)}</td>
                    <td className="px-4 py-3.5 text-gray-500">{app.applied_on}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full ${status.cls}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {ready && (
                        <button
                          className="text-blue-700 hover:text-blue-900 text-xs font-bold"
                          onClick={(e) => { e.stopPropagation(); navigate(`/card/${app.id}`); }}
                        >
                          Review →
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-gray-400 text-center pb-4">
          All data sources are mocked for demonstration. Applications with in-progress data pulls cannot be opened yet.
        </p>
      </main>
    </div>
  );
}
