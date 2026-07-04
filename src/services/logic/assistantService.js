// Mock GenAI assistant — grounded, read-only, explains the card.
// It answers ONLY from facts computed by the scoring/recommendation services
// (never invents numbers, never decides). A real LLM with the same fact sheet
// as its only context replaces this in Phase 7.

import { computeScores } from "./scoringService";
import { computeRecommendation } from "./recommendationService";
import { buildRoadmap } from "./roadmapService";

const MOCK_LATENCY_MS = 600;

function fmt(n) {
  const abs = Math.abs(n);
  if (abs >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `₹${(n / 1000).toFixed(0)}K`;
  return `₹${Math.round(n)}`;
}

const METRIC_NAMES = {
  revenueStability: "Revenue Stability",
  cashFlow: "Cash Flow",
  growthTrajectory: "Growth Trajectory",
  profitability: "Profitability",
  compliance: "Compliance",
  debtCapacity: "Debt Capacity",
};

// Everything the assistant is allowed to know — computed, not invented.
function buildFactSheet(data) {
  const scores = computeScores(data);
  const rec = computeRecommendation(data);
  const roadmap = buildRoadmap(data);
  return { business: data.business, scores, rec, roadmap };
}

function answerFor(question, facts) {
  const q = question.toLowerCase();
  const { business, scores, rec } = facts;
  const { healthScore, credibilityScore, metrics, anomalies } = scores;

  if (/(credib|fraud|anomal|trust|suspic|round|fake)/.test(q)) {
    if (anomalies.length === 0)
      return `The Data Credibility Score is ${credibilityScore}/100. No anomalies were detected: UPI inflows are diversified, GST turnover reconciles with bank credits month-to-month, and there is no suspicious pre-application activity.`;
    return `The Data Credibility Score is ${credibilityScore}/100 because ${anomalies.length} anomalies were detected:\n${anomalies.map((a) => `• ${a}`).join("\n")}\n\nSee the Evidence & Forecast page for the underlying charts.`;
  }

  if (/(health score|overall|why.*(score|rating)|how.*(score|computed|calculated))/.test(q)) {
    const parts = Object.entries(metrics)
      .map(([k, v]) => `• ${METRIC_NAMES[k]}: ${v}/100`)
      .join("\n");
    return `The Financial Health Score is ${healthScore}/100, a weighted combination of six metrics:\n${parts}\n\nWeights: Revenue Stability 20%, Cash Flow 20%, Profitability 20%, Growth 15%, Compliance 15%, Debt Capacity 10%.`;
  }

  if (/(emi|repay|afford|forecast|cash flow|surplus|instal)/.test(q)) {
    return `Requested loan: ${fmt(business.loan_amount_requested)}. The proposed EMI (5 yrs @ 11%) plus existing obligations totals ${fmt(rec.totalEmi)}/month, against a forecast average surplus of ${fmt(rec.avgForecastNet)}/month. The EMI is ${rec.emiCovered ? "covered by the forecast surplus" : "NOT covered by the forecast surplus"}.`;
  }

  if (/(recommend|decision|approve|decline|refer|verdict|should)/.test(q)) {
    return `The system recommendation is ${rec.verdict}:\n${rec.reasons.map((r) => `• ${r}`).join("\n")}\n\nNote: this is advisory only — the credit decision is yours, and I cannot make it for you.`;
  }

  if (/(improve|roadmap|better|fix|advice|borrower)/.test(q)) {
    const items = facts.roadmap.items;
    if (items.length === 0) return `The profile is already strong — no improvement items were generated.`;
    return `The improvement roadmap has ${items.length} items, highest priority first:\n${items.map((it, i) => `${i + 1}. ${it.title} (${it.timeline})`).join("\n")}\n\nThe full borrower-facing version is on the Roadmap page.`;
  }

  for (const [key, name] of Object.entries(METRIC_NAMES)) {
    if (q.includes(name.toLowerCase()) || q.includes(key.toLowerCase())) {
      return `${name} scores ${metrics[key]}/100 for ${business.name}. It contributes to the overall health score of ${healthScore}/100; the metric bars on the Health Card show how it compares with the other five factors.`;
    }
  }

  if (/(who|business|company|about|profile|gstin|sector)/.test(q)) {
    return `${business.name} is a ${business.vintage_years}-year-old ${business.type.toLowerCase()} in ${business.sector} (${business.city}), GSTIN ${business.gstin}, applying for ${fmt(business.loan_amount_requested)}.`;
  }

  // Grounding refusal — never improvise outside the card.
  return `I can only explain what is on this health card — the scores, the ${anomalies.length ? "detected anomalies" : "credibility checks"}, the EMI forecast, the system recommendation, and the improvement roadmap. Could you rephrase your question around one of those? I never make lending decisions or use information outside the card.`;
}

export const SUGGESTED_QUESTIONS = [
  "Why is the credibility score low?",
  "How is the health score computed?",
  "Can they afford the EMI?",
  "What is the recommendation?",
  "How can the borrower improve?",
];

export function askAssistant(question, data) {
  const facts = buildFactSheet(data);
  return new Promise((resolve) =>
    setTimeout(() => resolve(answerFor(question, facts)), MOCK_LATENCY_MS)
  );
}
