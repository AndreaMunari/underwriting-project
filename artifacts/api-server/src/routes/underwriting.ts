import { Router, type IRouter } from "express";
import {
  CalculateAmortizationBody,
  CreateRiskBody,
  GenerateMemoBody,
  UpdateDealStageBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

const stages = [
  "Sourcing",
  "Screening",
  "Underwriting",
  "Due Diligence",
  "Financial Analysis",
  "Risk Assessment",
  "Investment Committee",
  "Closing",
];

type Deal = {
  id: number;
  name: string;
  amount: number;
  instrument: string;
  sponsor: string;
  borrower: string;
  intermediary: string;
  lender: string;
  stage: string;
};

const deals: Deal[] = [
  { id: 1, name: "Atlas Logistics — Unitranche", amount: 150, instrument: "Senior Secured First-Lien Term Loan", sponsor: "Silver Lake", borrower: "Atlas Logistics", intermediary: "J.P. Morgan", lender: "LendFlow Credit Fund II", stage: "Underwriting" },
  { id: 2, name: "HarborTrack Compliance", amount: 30, instrument: "Subordinated Mezzanine Facility", sponsor: "HgCapital", borrower: "HarborTrack", intermediary: "Jefferies", lender: "LendFlow Credit Fund II", stage: "Due Diligence" },
  { id: 3, name: "Northstar Logistics Roll-up", amount: 82, instrument: "Senior Secured First-Lien Term Loan", sponsor: "Thoma Bravo", borrower: "Northstar Logistics", intermediary: "Barclays", lender: "LendFlow Credit Fund II", stage: "Screening" },
  { id: 4, name: "Alpine Data Centers", amount: 215, instrument: "Senior Secured Second-Lien", sponsor: "EQT", borrower: "Alpine Data Centers", intermediary: "Goldman Sachs", lender: "LendFlow Credit Fund II", stage: "Investment Committee" },
  { id: 5, name: "Mosaic Fleet Services", amount: 46, instrument: "Senior Secured First-Lien Term Loan", sponsor: "Bain Capital", borrower: "Mosaic Fleet", intermediary: "RBC Capital Markets", lender: "LendFlow Credit Fund II", stage: "Sourcing" },
];

type Risk = { id: number; dealId: number; category: string; description: string; severity: string; mitigant: string; reference: string };
const risks: Risk[] = [
  { id: 1, dealId: 1, category: "Revenue Concentration", description: "Top customer represents 24% of LTM revenue, above the 20% diligence threshold.", severity: "High", mitigant: "Customer concentration reporting covenant; minimum diversification plan.", reference: "Section 4.02(c)" },
  { id: 2, dealId: 1, category: "Adjusted EBITDA", description: "$3.1M of add-backs require validation against recurring cost savings.", severity: "Medium", mitigant: "EBITDA add-back cap and independent QoE sign-off.", reference: "Section 1.01" },
  { id: 3, dealId: 1, category: "Change of Control", description: "Two material contracts trigger a consent requirement on sponsor exit.", severity: "Low", mitigant: "Change-of-control consent process and mandatory prepayment.", reference: "Section 5.04" },
];

router.get("/deals", (_req, res) => res.json(deals));
router.put("/deals/:id/stage", (req, res) => {
  const body = UpdateDealStageBody.parse(req.body);
  if (!stages.includes(body.stage)) {
    res.status(400).json({ error: "Unknown stage" });
    return;
  }
  const deal = deals.find((item) => item.id === Number(req.params.id));
  if (!deal) {
    res.status(404).json({ error: "Deal not found" });
    return;
  }
  deal.stage = body.stage;
  res.json(deal);
});

router.post("/amortization", (req, res) => {
  const input = CalculateAmortizationBody.parse(req.body);
  const benchmark = input.benchmark.toUpperCase() === "SOFR" ? 0.0435 : 0.0325;
  const effectiveRate = Math.max(benchmark, input.floor / 100) + input.spreadBps / 10000;
  const periods = input.maturityYears;
  let balance = input.principal;
  const schedule = Array.from({ length: periods }, (_, index) => {
    const beginningBalance = balance;
    const principalPayment = input.amortizationType === "Linear"
      ? input.principal / periods
      : input.amortizationType.includes("1%")
        ? (index === periods - 1 ? balance : input.principal * 0.01)
        : index === periods - 1 ? balance : 0;
    const interest = beginningBalance * effectiveRate;
    balance = Math.max(0, beginningBalance - principalPayment);
    return { period: index + 1, beginningBalance, interest, principalPayment, endingBalance: balance };
  });
  // The API exposes rates as percentage points for display (for example, 9.85), while calculations retain decimals.
  res.json({ schedule, effectiveRate: effectiveRate * 100, totalInterest: schedule.reduce((sum, row) => sum + row.interest, 0) });
});

router.get("/risks", (req, res) => {
  const dealId = Number(req.query.dealId);
  res.json(Number.isFinite(dealId) && dealId > 0 ? risks.filter((risk) => risk.dealId === dealId) : risks);
});
router.post("/risks", (req, res) => {
  const input = CreateRiskBody.parse(req.body);
  const risk = { id: risks.length ? Math.max(...risks.map((item) => item.id)) + 1 : 1, ...input };
  risks.push(risk);
  res.status(201).json(risk);
});

router.post("/generate-memo", async (req, res) => {
  const input = GenerateMemoBody.parse(req.body);
  await new Promise((resolve) => setTimeout(resolve, 1200));
  const riskLines = input.risks.map((risk) => `- ${risk.category} (${risk.severity}): ${risk.description} Mitigant: ${risk.mitigant} [Credit Agreement ${risk.reference}]`).join("\n");
  const memo = `EXECUTIVE SUMMARY & DECISION SNAPSHOT\n\nRecommend approval of ${input.dealName} subject to the conditions precedent and covenant package below. The proposed structure offers an attractive risk-adjusted return with first-priority security and meaningful sponsor support. ${input.terms}\n\nINVESTMENT CREDIT THESIS\n\nThe borrower presents a defensible market position, recurring revenue characteristics, and a sponsor with demonstrated execution capacity. Base-case deleveraging is supported by cash conversion and disciplined capex. Structural protections include a robust maintenance covenant package, cash sweep mechanics, and customary lender consent rights. [Atlas Logistics 2024 10-K, Page 14]\n\nUNDERWRITING FINANCIAL METRICS\n\nUnderwriting should remain anchored to lender-adjusted EBITDA, with all identified add-backs subject to independent validation. Interest coverage and leverage headroom should be monitored quarterly against the covenant thresholds. [Quality of Earnings Report, Page 28]\n\nRISKS & MITIGANTS\n\n${riskLines}\n\nCONCLUSION\n\nProceed to Investment Committee subject to final legal diligence, confirmation of customer concentration remediation, and receipt of executed documentation.`;
  res.json({ memo });
});

export default router;
