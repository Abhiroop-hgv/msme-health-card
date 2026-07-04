// Simple math stubs for Phase 3 — replaced by Prophet/ARIMA in Phase 6.

const LOAN_TENURE_MONTHS = 60;
const LOAN_ANNUAL_RATE = 0.11;

export function computeProposedEmi(principal) {
  const r = LOAN_ANNUAL_RATE / 12;
  const n = LOAN_TENURE_MONTHS;
  return Math.round((principal * r * (1 + r) ** n) / ((1 + r) ** n - 1));
}

// Least-squares linear trend over historical net monthly cash flow,
// projected 6 months forward.
export function forecastCashFlow(monthlyTransactions, monthsAhead = 6) {
  const history = monthlyTransactions.map((m, i) => ({
    index: i,
    month: m.month,
    net: m.credits - m.debits,
  }));

  const n = history.length;
  const sumX = history.reduce((s, p) => s + p.index, 0);
  const sumY = history.reduce((s, p) => s + p.net, 0);
  const sumXY = history.reduce((s, p) => s + p.index * p.net, 0);
  const sumX2 = history.reduce((s, p) => s + p.index * p.index, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  const lastMonth = history[n - 1].month; // "YYYY-MM"
  const [ly, lm] = lastMonth.split("-").map(Number);

  const forecast = [];
  for (let k = 1; k <= monthsAhead; k++) {
    const idx = n - 1 + k;
    const total = lm - 1 + k;
    const year = ly + Math.floor(total / 12);
    const month = (total % 12) + 1;
    forecast.push({
      month: `${year}-${String(month).padStart(2, "0")}`,
      net: Math.round(slope * idx + intercept),
      forecast: true,
    });
  }

  return { history, forecast };
}

// Evidence series for the anomaly drill-down: GST sales vs bank credits per month.
export function gstVsBankSeries(gst, bank) {
  return gst.monthly_turnover.map((m, i) => ({
    month: m.month.slice(5),
    "GST Sales": Math.round(m.sales / 1000),
    "Bank Credits": Math.round((bank.monthly_transactions[i]?.credits ?? 0) / 1000),
  }));
}
