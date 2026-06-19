import { Bill, BillResult, LedgerTotals, PlanConfig } from "./types";

/** Round to the nearest cent to avoid floating-point drift. */
function cents(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Processes one bill against the plan, given the patient's accumulated
 * deductible and OOPM spend so far this session.
 *
 * Rules encoded here:
 * 1. If the OOPM has already been fully met, the insurer pays the bill in full.
 * 2. A fixed copay is taken from the bill first. It may also reduce the
 *    remaining deductible, depending on the plan setting.
 * 3. The rest of the bill fills the remaining deductible. Only the amount
 *    left after the deductible is met is split by the coinsurance rate.
 * 4. Whatever the patient would owe is capped by the OOPM remaining; any
 *    amount above that cap is paid by the insurer instead.
 */
export function processBill(
  plan: PlanConfig,
  accumulated: { deductible: number; oopm: number },
  bill: Bill
): BillResult {
  const billedAmount = Math.max(bill.billedAmount, 0);
  const remainingOopmBefore = Math.max(plan.oopMax - accumulated.oopm, 0);

  // Case 1: OOPM already met before this bill — insurer covers it all.
  if (remainingOopmBefore <= 0) {
    return {
      billId: bill.id,
      patientPaid: 0,
      insurerPaid: cents(billedAmount),
      copayPaid: 0,
      copayAppliedToDeductible: 0,
      deductiblePaid: 0,
      coinsurancePaid: 0,
      coinsuranceEligibleAmount: 0,
      coinsuranceRateApplied: null,
      appliedToDeductible: 0,
      deductibleBalanceAfter: accumulated.deductible,
      oopmBalanceAfter: accumulated.oopm,
      oopmReachedThisBill: false,
      deductibleMetThisBill: false,
      note: "Out-of-pocket max already met — insurer pays 100%.",
    };
  }

  const copay = bill.hasCopay
    ? Math.min(Math.max(bill.copayAmount, 0), billedAmount)
    : 0;
  const billAfterCopay = billedAmount - copay;
  const deductibleMetBefore = accumulated.deductible >= plan.deductible;
  const remainingDeductibleBefore = Math.max(plan.deductible - accumulated.deductible, 0);
  const copayDeductibleCredit = plan.copayCountsTowardDeductible
    ? Math.min(copay, remainingDeductibleBefore)
    : 0;
  const remainingDeductibleAfterCopay = remainingDeductibleBefore - copayDeductibleCredit;
  const rawDeductiblePaid = Math.min(remainingDeductibleAfterCopay, billAfterCopay);
  const coinsuranceEligibleAmount = cents(billAfterCopay - rawDeductiblePaid);
  const rawCoinsurancePaid = cents(
    coinsuranceEligibleAmount * (plan.coinsuranceRate / 100)
  );
  const rawPatientPortion = copay + rawDeductiblePaid + rawCoinsurancePaid;

  // Cap by remaining OOPM while retaining how the payment was allocated.
  const patientPaid = Math.min(rawPatientPortion, remainingOopmBefore);
  let paymentRemaining = patientPaid;
  const copayPaid = Math.min(copay, paymentRemaining);
  paymentRemaining -= copayPaid;
  const deductiblePaid = Math.min(rawDeductiblePaid, paymentRemaining);
  paymentRemaining -= deductiblePaid;
  const coinsurancePaid = Math.min(rawCoinsurancePaid, paymentRemaining);
  const appliedToDeductible =
    Math.min(copayDeductibleCredit, copayPaid) + deductiblePaid;
  const copayAppliedToDeductible = Math.min(copayDeductibleCredit, copayPaid);

  const insurerPaid = cents(billedAmount - patientPaid);
  const newDeductibleBalance = cents(
    Math.min(accumulated.deductible + appliedToDeductible, plan.deductible)
  );
  const newOopmBalance = cents(Math.min(accumulated.oopm + patientPaid, plan.oopMax));
  const oopmReachedThisBill =
    accumulated.oopm < plan.oopMax && newOopmBalance >= plan.oopMax;
  const deductibleMetThisBill = !deductibleMetBefore && newDeductibleBalance >= plan.deductible;

  const parts: string[] = [];
  if (copayPaid > 0) parts.push(`${formatCurrency(copayPaid)} copay`);
  if (deductiblePaid > 0) parts.push(`${formatCurrency(deductiblePaid)} toward deductible`);
  if (coinsuranceEligibleAmount > 0) {
    parts.push(
      `${plan.coinsuranceRate}% coinsurance on ${formatCurrency(coinsuranceEligibleAmount)}`
    );
  }
  let note = parts.length > 0 ? parts.join(" + ") : "No subscriber payment.";
  if (oopmReachedThisBill) note += " Out-of-pocket max reached on this bill.";

  // Mutate the running accumulator so subsequent bills in the same pass see it.
  accumulated.deductible = newDeductibleBalance;
  accumulated.oopm = newOopmBalance;

  return {
    billId: bill.id,
    patientPaid: cents(patientPaid),
    insurerPaid,
    copayPaid: cents(copayPaid),
    copayAppliedToDeductible: cents(copayAppliedToDeductible),
    deductiblePaid: cents(deductiblePaid),
    coinsurancePaid: cents(coinsurancePaid),
    coinsuranceEligibleAmount,
    coinsuranceRateApplied: coinsuranceEligibleAmount > 0 ? plan.coinsuranceRate : null,
    appliedToDeductible: cents(appliedToDeductible),
    deductibleBalanceAfter: newDeductibleBalance,
    oopmBalanceAfter: newOopmBalance,
    oopmReachedThisBill,
    deductibleMetThisBill,
    note,
  };
}

/** Runs every bill through the plan in order, returning per-bill results and totals. */
export function processLedger(
  plan: PlanConfig,
  bills: Bill[]
): { results: BillResult[]; totals: LedgerTotals } {
  const accumulated = {
    deductible: Math.max(plan.startingDeductibleSpent, 0),
    oopm: Math.max(plan.startingOopmSpent, 0),
  };

  const results: BillResult[] = [];
  for (const bill of bills) {
    results.push(processBill(plan, accumulated, bill));
  }

  const totals: LedgerTotals = results.reduce<LedgerTotals>(
    (acc, r) => ({
      totalBilled: cents(acc.totalBilled + r.patientPaid + r.insurerPaid),
      totalPatientPaid: cents(acc.totalPatientPaid + r.patientPaid),
      totalInsurerPaid: cents(acc.totalInsurerPaid + r.insurerPaid),
      finalDeductibleBalance: r.deductibleBalanceAfter,
      finalOopmBalance: r.oopmBalanceAfter,
    }),
    {
      totalBilled: 0,
      totalPatientPaid: 0,
      totalInsurerPaid: 0,
      finalDeductibleBalance: accumulated.deductible,
      finalOopmBalance: accumulated.oopm,
    }
  );

  return { results, totals };
}

export function formatCurrency(value: number): string {
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function clampPercent(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(Math.max(value, 0), 100);
}
