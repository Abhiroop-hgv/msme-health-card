// Mock ML service — mimics the Phase 6 Python microservice's API shape
// (Isolation Forest anomalies, scorecard weights, Prophet-style forecast)
// so the real service can be swapped in behind the same interface.
// All "models" here are deterministic math stubs with simulated latency.

import { forecastCashFlow } from "./forecastService";

const MOCK_LATENCY_MS = 400;

function respond(model, payload) {
  return new Promise((resolve) =>
    setTimeout(
      () => resolve({ model, version: "mock-0.1", generated_at: new Date().toISOString(), ...payload }),
      MOCK_LATENCY_MS
    )
  );
}

function mean(arr) {
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stddev(arr) {
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / arr.length) || 1;
}

// "Isolation Forest" — per-month anomaly scores (0 = normal, 1 = highly anomalous),
// approximated from z-scores across sales, net cash flow and GST/bank divergence.
export function scoreAnomalies(data) {
  const sales = data.gst.monthly_turnover.map((m) => m.sales);
  const nets = data.bank.monthly_transactions.map((m) => m.credits - m.debits);
  const divergences = data.gst.monthly_turnover.map((m, i) => {
    const credits = data.bank.monthly_transactions[i]?.credits ?? 0;
    return Math.abs(credits - m.sales) / m.sales;
  });

  const sMean = mean(sales), sStd = stddev(sales);
  const nMean = mean(nets), nStd = stddev(nets);

  const points = data.gst.monthly_turnover.map((m, i) => {
    const zSales = Math.abs(sales[i] - sMean) / sStd;
    const zNet = Math.abs(nets[i] - nMean) / nStd;
    const div = Math.min(divergences[i], 3) / 3;
    const score = Math.min(1, (zSales * 0.4 + zNet * 0.2) / 2.5 + div * 0.5);
    return { month: m.month, anomaly_score: Number(score.toFixed(2)) };
  });

  const flagged = points.filter((p) => p.anomaly_score >= 0.5).map((p) => p.month);

  return respond("isolation-forest", {
    points,
    flagged_months: flagged,
    contamination_estimate: Number((flagged.length / points.length).toFixed(2)),
  });
}

// "Scorecard" — the weights behind the health score. Static here; a trained
// logistic-regression scorecard produces these in the real service.
export function getScorecardWeights() {
  return respond("scorecard", {
    weights: {
      revenueStability: 0.20,
      cashFlow: 0.20,
      growthTrajectory: 0.15,
      profitability: 0.20,
      compliance: 0.15,
      debtCapacity: 0.10,
    },
    trained_on: "rule-based (untrained mock)",
  });
}

// "Prophet/ARIMA" forecast — wraps the linear-trend stub and adds a widening
// confidence band, the way a real probabilistic forecast would return it.
export function forecastNetCashFlow(data, monthsAhead = 6) {
  const { history, forecast } = forecastCashFlow(data.bank.monthly_transactions, monthsAhead);
  const residualStd = stddev(history.map((h) => h.net));

  return respond("prophet", {
    history: history.map((h) => ({ month: h.month, net: h.net })),
    forecast: forecast.map((f, i) => ({
      month: f.month,
      net: f.net,
      lower: Math.round(f.net - residualStd * (1 + i * 0.25)),
      upper: Math.round(f.net + residualStd * (1 + i * 0.25)),
    })),
  });
}
