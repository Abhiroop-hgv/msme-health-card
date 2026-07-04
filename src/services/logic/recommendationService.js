import { computeScores } from "./scoringService";
import { forecastCashFlow, computeProposedEmi } from "./forecastService";

// System recommendation — advisory only. The officer always decides (Phase 4
// human-in-the-loop); a trained scorecard replaces these rules in a later phase.
export function computeRecommendation(data) {
  const { healthScore, credibilityScore, anomalies } = computeScores(data);

  const { forecast } = forecastCashFlow(data.bank.monthly_transactions);
  const avgForecastNet = forecast.reduce((s, f) => s + f.net, 0) / forecast.length;
  const proposedEmi = computeProposedEmi(data.business.loan_amount_requested);
  const totalEmi = proposedEmi + (data.credit_bureau.total_emi_per_month || 0);
  const emiCovered = avgForecastNet > totalEmi;

  const reasons = [];
  let verdict;

  if (credibilityScore < 50) {
    verdict = "DECLINE";
    reasons.push(`Data credibility is critically low (${credibilityScore}/100) — the health score cannot be trusted.`);
    anomalies.forEach((a) => reasons.push(a));
  } else if (healthScore >= 70 && credibilityScore >= 75 && emiCovered) {
    verdict = "APPROVE";
    reasons.push(`Strong financial health (${healthScore}/100) backed by credible data (${credibilityScore}/100).`);
    reasons.push(`Forecast surplus of ₹${Math.round(avgForecastNet / 1000)}K/mo comfortably covers the total EMI of ₹${Math.round(totalEmi / 1000)}K/mo.`);
  } else {
    verdict = "REFER";
    if (healthScore < 70) reasons.push(`Health score is moderate (${healthScore}/100) — some risk areas need closer review.`);
    if (credibilityScore < 75) reasons.push(`Credibility concerns (${credibilityScore}/100) warrant manual verification of flagged data.`);
    if (!emiCovered) reasons.push(`Forecast surplus (₹${Math.round(avgForecastNet / 1000)}K/mo) does not cover the total EMI (₹${Math.round(totalEmi / 1000)}K/mo) — consider a smaller amount or longer tenure.`);
    if (reasons.length === 0) reasons.push("Mixed indicators — senior review recommended.");
  }

  return { verdict, reasons, healthScore, credibilityScore, emiCovered, avgForecastNet, totalEmi };
}

// --- Officer decision persistence (localStorage; a backend replaces this later) ---

const STORAGE_KEY = "msme_officer_decisions";

export function getDecision(businessId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  return all[businessId] ?? null;
}

export function saveDecision(businessId, decision) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  all[businessId] = { ...decision, recorded_at: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  return all[businessId];
}

export function clearDecision(businessId) {
  const all = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  delete all[businessId];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}
