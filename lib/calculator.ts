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
 * 2. If the bill is copay-based, the copay is the patient's entire
 *    responsibility for that bill (it does not separately pass through
 *    coinsurance). The copay may count toward both the deductible and OOPM,
 *    depending on the plan's copayCountsTowardDeductible setting.
 * 3. If the bill is not copay-based, the billed amount first fills any
 *    remaining deductible, then the remainder is split by the coinsurance
 *    rate.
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
      appliedToDeductible: 0,
      deductibleBalanceAfter: accumulated.deductible,
      oopmBalanceAfter: accumulated.oopm,
      oopmReachedThisBill: false,
      deductibleMetThisBill: false,
      note: "Out-of-pocket max already met — insurer pays 100%.",
    };
  }

  let rawPatientPortion = 0;
  let rawAppliedToDeductible = 0;
  let note: string;
  const deductibleMetBefore = accumulated.deductible >= plan.deductible;

  if (bill.hasCopay) {
    const copay = Math.min(Math.max(bill.copayAmount, 0), billedAmount);
    rawPatientPortion = copay;
    rawAppliedToDeductible = plan.copayCountsTowardDeductible ? copay : 0;
    note = "Copay applies — bill resolved by copay alone.";
  } else {
    const remainingDeductible = Math.max(plan.deductible - accumulated.deductible, 0);
    const toDeductible = Math.min(remainingDeductible, billedAmount);
    const afterDeductible = billedAmount - toDeductible;
    const coinsurance = afterDeductible * (plan.coinsuranceRate / 100);

    rawAppliedToDeductible = toDeductible;
    rawPatientPortion = toDeductible + coinsurance;

    if (toDeductible > 0 && afterDeductible > 0) {
      note = "Deductible applied, then coinsurance on the remainder.";
    } else if (toDeductible > 0 && afterDeductible === 0) {
      note = "Fully applied to deductible.";
    } else if (!deductibleMetBefore && toDeductible === 0) {
      // billedAmount was 0, edge case
      note = "No charge.";
    } else {
      note = "Deductible already met — coinsurance applied.";
    }
  }

  // Cap by remaining OOPM.
  const patientPaid = Math.min(rawPatientPortion, remainingOopmBefore);
  const oopmReachedThisBill = patientPaid < rawPatientPortion;
  // If the OOPM cap bites, the deductible credit can't exceed what was
  // actually paid out of pocket.
  const appliedToDeductible = Math.min(rawAppliedToDeductible, patientPaid);

  if (oopmReachedThisBill) {
    note = "Out-of-pocket max reached during this bill — remainder covered in full.";
  }

  const insurerPaid = cents(billedAmount - patientPaid);
  const newDeductibleBalance = cents(accumulated.deductible + appliedToDeductible);
  const newOopmBalance = cents(accumulated.oopm + patientPaid);
  const deductibleMetThisBill = !deductibleMetBefore && newDeductibleBalance >= plan.deductible;

  // Mutate the running accumulator so subsequent bills in the same pass see it.
  accumulated.deductible = newDeductibleBalance;
  accumulated.oopm = newOopmBalance;

  return {
    billId: bill.id,
    patientPaid: cents(patientPaid),
    insurerPaid,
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
