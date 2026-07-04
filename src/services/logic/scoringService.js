// Weights for the six metrics that make up the Health Score
const WEIGHTS = {
  revenueStability: 0.20,
  cashFlow: 0.20,
  growthTrajectory: 0.15,
  profitability: 0.20,
  compliance: 0.15,
  debtCapacity: 0.10,
};

function stddev(arr) {
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return Math.sqrt(arr.reduce((s, v) => s + (v - mean) ** 2, 0) / arr.length);
}

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function computeScores(data) {
  const { gst, bank, credit_bureau } = data;

  // --- Revenue Stability ---
  const sales = gst.monthly_turnover.map((m) => m.sales);
  const mean = sales.reduce((a, b) => a + b, 0) / sales.length;
  const cv = stddev(sales) / mean; // coefficient of variation
  const revenueStability = clamp(100 - cv * 200);

  // --- Cash Flow ---
  const totalBounces = bank.monthly_transactions.reduce((s, m) => s + m.bounces, 0);
  const avgNetFlow = bank.monthly_transactions.reduce(
    (s, m) => s + (m.credits - m.debits),
    0
  ) / bank.monthly_transactions.length;
  const avgCredits = bank.monthly_transactions.reduce((s, m) => s + m.credits, 0) /
    bank.monthly_transactions.length;
  const netRatio = avgNetFlow / avgCredits;
  const bouncePenalty = Math.min(totalBounces * 5, 40);
  const cashFlow = clamp(netRatio * 150 - bouncePenalty + 30);

  // --- Growth Trajectory ---
  const firstThreeSales = sales.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  const lastThreeSales = sales.slice(-3).reduce((a, b) => a + b, 0) / 3;
  const growthRate = (lastThreeSales - firstThreeSales) / firstThreeSales;
  const growthTrajectory = clamp(50 + growthRate * 100);

  // --- Profitability ---
  const totalSales = gst.monthly_turnover.reduce((s, m) => s + m.sales, 0);
  const totalPurchases = gst.monthly_turnover.reduce((s, m) => s + m.purchases, 0);
  const margin = (totalSales - totalPurchases) / totalSales;
  const profitability = clamp(margin * 250);

  // --- Compliance ---
  const filed = gst.filing_history.filter((f) => f.filed).length;
  const onTime = gst.filing_history.filter((f) => f.filed && f.days_late === 0).length;
  const gstActive = gst.status === "ACTIVE" ? 10 : 0;
  const compliance = clamp((onTime / 12) * 80 + (filed / 12) * 10 + gstActive);

  // --- Debt Capacity ---
  const monthlyIncome = mean;
  const existingEmi = credit_bureau.total_emi_per_month || 0;
  const foir = existingEmi / monthlyIncome; // Fixed Obligation to Income Ratio
  const debtCapacity = clamp(100 - foir * 200);

  const metrics = { revenueStability, cashFlow, growthTrajectory, profitability, compliance, debtCapacity };

  const healthScore = clamp(
    Object.entries(WEIGHTS).reduce((s, [k, w]) => s + metrics[k] * w, 0)
  );

  // --- Credibility Score & Anomalies ---
  const anomalies = [];

  // 1. UPI round-tripping check
  const topCounterparty = bank.upi_counterparties.reduce(
    (max, c) => (c.inflow_pct > max.inflow_pct ? c : max),
    bank.upi_counterparties[0]
  );
  const roundTripping = topCounterparty.inflow_pct > 60;
  if (roundTripping) {
    anomalies.push(
      `${topCounterparty.inflow_pct.toFixed(1)}% of UPI inflows from single counterparty "${topCounterparty.name}" — possible round-tripping`
    );
  }

  // 2. GST vs Bank mismatch — compared month-by-month, since annual totals
  // can coincidentally agree while monthly patterns are inconsistent
  const mismatchRatio = gst.monthly_turnover.reduce((s, m, i) => {
    const credits = bank.monthly_transactions[i]?.credits ?? 0;
    return s + Math.abs(credits - m.sales) / m.sales;
  }, 0) / gst.monthly_turnover.length;
  const gstBankMismatch = mismatchRatio > 0.3;
  if (gstBankMismatch) {
    anomalies.push(
      `GST turnover does not reconcile with bank credits — average monthly divergence of ${(mismatchRatio * 100).toFixed(0)}% between declared sales and money actually hitting the account`
    );
  }

  // 3. Activity spike before application
  const recentSales = sales.slice(-6).reduce((a, b) => a + b, 0) / 6;
  const earlierSales = sales.slice(0, 6).reduce((a, b) => a + b, 0) / 6;
  const spikeRatio = recentSales / earlierSales;
  const activitySpike = spikeRatio > 2.5;
  if (activitySpike) {
    anomalies.push(
      `Revenue spiked ${spikeRatio.toFixed(1)}× in the 6 months before application — unusual pre-application activity`
    );
  }

  // 4. No CIBIL history
  if (!credit_bureau.cibil_available) {
    anomalies.push("No CIBIL credit history found — borrower is credit-invisible");
  }

  // Credibility score
  let credibilityScore = 100;
  if (roundTripping) credibilityScore -= 35;
  if (gstBankMismatch) credibilityScore -= 25;
  if (activitySpike) credibilityScore -= 20;
  if (!credit_bureau.cibil_available) credibilityScore -= 10;
  credibilityScore = clamp(credibilityScore);

  return { healthScore, credibilityScore, metrics, anomalies };
}
