import { computeScores } from "./scoringService";

// Borrower-facing improvement roadmap — turns weak metrics and credibility
// issues into plain-language actions the business owner can take.

const METRIC_ADVICE = {
  revenueStability: {
    title: "Make your monthly income steadier",
    why: "Lenders trust businesses whose sales don't swing wildly month to month.",
    actions: [
      "Encourage regular customers with monthly supply contracts or subscriptions",
      "Offer small discounts in slow months to smooth out seasonal dips",
      "Route ALL sales through your bank account or UPI so steady income is visible",
    ],
    timeline: "3–6 months",
  },
  cashFlow: {
    title: "Keep more cash in the account and avoid bounces",
    why: "Cheque/ECS bounces and thin balances are the strongest warning signs a bank sees.",
    actions: [
      "Maintain a minimum balance buffer of at least one month's expenses",
      "Set up payment reminders so EMIs and supplier payments never bounce",
      "Delay non-urgent purchases when the account is running low",
    ],
    timeline: "1–3 months",
  },
  growthTrajectory: {
    title: "Show steady growth",
    why: "A gently rising sales trend tells the bank your business is expanding sustainably.",
    actions: [
      "List your products on ONDC / online marketplaces to reach new customers",
      "Track monthly sales and set small, realistic growth targets",
      "Invoice everything — unbilled cash sales are invisible growth",
    ],
    timeline: "6–12 months",
  },
  profitability: {
    title: "Improve your margins",
    why: "The gap between what you sell for and what you buy for is what repays a loan.",
    actions: [
      "Negotiate bulk discounts with your top suppliers",
      "Drop or reprice products that sell at a loss",
      "Claim all eligible GST input tax credit — it directly improves margin",
    ],
    timeline: "3–6 months",
  },
  compliance: {
    title: "File GST returns on time, every time",
    why: "Late filings suggest disorganisation; a clean filing record is free credibility.",
    actions: [
      "Set a monthly reminder 5 days before the GSTR filing due date",
      "Use a GST accountant or an app that auto-files from your invoices",
      "Keep your GSTIN active and details up to date",
    ],
    timeline: "Immediate",
  },
  debtCapacity: {
    title: "Reduce existing debt burden",
    why: "The more of your income already goes to EMIs, the less room for a new loan.",
    actions: [
      "Close small high-interest loans first (credit cards, app loans)",
      "Avoid taking new personal loans while this application is active",
      "Consider a longer tenure to reduce the monthly EMI load",
    ],
    timeline: "3–12 months",
  },
};

const CREDIBILITY_ADVICE = {
  concentration: {
    title: "Diversify who pays you",
    why: "When most of your money comes from one person or firm, it looks like circular transactions rather than real trade.",
    actions: [
      "Collect payments from each real customer directly instead of through one aggregator",
      "Avoid routing personal or family transfers through the business account",
      "Keep business and personal accounts strictly separate",
    ],
    timeline: "1–3 months",
  },
  mismatch: {
    title: "Match your GST returns to your bank account",
    why: "Sales declared to GST should appear as bank credits. Mismatches look like inflated or hidden turnover.",
    actions: [
      "Deposit all cash sales into the business account before month end",
      "Declare actual turnover in GSTR-1 — no more, no less",
      "Reconcile bank statement vs GST filing every month",
    ],
    timeline: "1–3 months",
  },
  history: {
    title: "Build a credit footprint",
    why: "With no credit history, the bank has nothing to trust. Small, well-repaid credit builds your file.",
    actions: [
      "Take a small business credit card or OD facility and repay in full monthly",
      "Buy inventory on supplier credit and pay on time",
      "After 6–9 months of clean repayment, your bureau score will exist and grow",
    ],
    timeline: "6–9 months",
  },
};

export function buildRoadmap(data) {
  const { healthScore, credibilityScore, metrics, anomalies } = computeScores(data);
  const items = [];

  // Credibility items first — they gate everything else
  const anomalyText = anomalies.join(" ");
  if (anomalyText.includes("counterparty")) {
    items.push({ ...CREDIBILITY_ADVICE.concentration, category: "credibility", severity: 1 });
  }
  if (anomalyText.includes("reconcile")) {
    items.push({ ...CREDIBILITY_ADVICE.mismatch, category: "credibility", severity: 1 });
  }
  if (anomalyText.includes("credit-invisible") || anomalyText.includes("CIBIL")) {
    items.push({ ...CREDIBILITY_ADVICE.history, category: "credibility", severity: 2 });
  }

  // Health metrics below 70, weakest first
  Object.entries(metrics)
    .filter(([, score]) => score < 70)
    .sort(([, a], [, b]) => a - b)
    .forEach(([key, score]) => {
      items.push({
        ...METRIC_ADVICE[key],
        category: "health",
        severity: score < 45 ? 1 : 2,
        currentScore: score,
      });
    });

  items.sort((a, b) => a.severity - b.severity);

  return { healthScore, credibilityScore, items };
}
