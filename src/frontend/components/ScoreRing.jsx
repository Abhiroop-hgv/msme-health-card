const RADIUS = 44;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function scoreColor(score, type) {
  if (type === "credibility") {
    if (score >= 75) return { stroke: "#16a34a", text: "text-green-700", bg: "bg-green-50", label: "High Credibility" };
    if (score >= 50) return { stroke: "#d97706", text: "text-amber-700", bg: "bg-amber-50", label: "Moderate Credibility" };
    return { stroke: "#dc2626", text: "text-red-700", bg: "bg-red-50", label: "Low Credibility" };
  }
  if (score >= 70) return { stroke: "#16a34a", text: "text-green-700", bg: "bg-green-50", label: "Healthy" };
  if (score >= 45) return { stroke: "#d97706", text: "text-amber-700", bg: "bg-amber-50", label: "Moderate" };
  return { stroke: "#dc2626", text: "text-red-700", bg: "bg-red-50", label: "Weak" };
}

export default function ScoreRing({ score, title, type }) {
  const color = scoreColor(score, type);
  const dash = (score / 100) * CIRCUMFERENCE;
  const gap = CIRCUMFERENCE - dash;

  return (
    <div className={`flex flex-col items-center p-6 rounded-xl border-2 ${color.bg} border-opacity-60`}
      style={{ borderColor: color.stroke }}>
      <p className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{title}</p>
      <svg viewBox="0 0 100 100" className="w-32 h-32">
        <circle cx="50" cy="50" r={RADIUS} fill="none" stroke="#e5e7eb" strokeWidth="8" />
        <circle
          cx="50" cy="50" r={RADIUS}
          fill="none"
          stroke={color.stroke}
          strokeWidth="8"
          strokeDasharray={`${dash} ${gap}`}
          strokeLinecap="round"
          transform="rotate(-90 50 50)"
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
        <text x="50" y="46" textAnchor="middle" className="font-bold" fontSize="22" fill={color.stroke} fontWeight="700">{score}</text>
        <text x="50" y="62" textAnchor="middle" fontSize="9" fill="#6b7280">/100</text>
      </svg>
      <span className={`mt-2 text-sm font-semibold ${color.text}`}>{color.label}</span>
    </div>
  );
}
