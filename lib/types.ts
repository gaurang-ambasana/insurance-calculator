export interface PlanConfig {
  /** Annual deductible amount, in dollars. */
  deductible: number;
  /** Patient's coinsurance share, as a percent (e.g. 20 = patient pays 20%). Applies after deductible is met. */
  coinsuranceRate: number;
  /** Annual out-of-pocket maximum, in dollars. */
  oopMax: number;
  /** Default copay suggested when a new bill is marked as copay-based. */
  defaultCopay: number;
  /** Amount already applied toward the deductible before this session (optional). */
  startingDeductibleSpent: number;
  /** Amount already applied toward the OOPM before this session (optional). */
  startingOopmSpent: number;
  /** Whether copay amounts count toward the annual deductible. */
  copayCountsTowardDeductible: boolean;
}

export interface Bill {
  id: string;
  description: string;
  billedAmount: number;
  hasCopay: boolean;
  copayAmount: number;
}

export interface BillResult {
  billId: string;
  patientPaid: number;
  insurerPaid: number;
  copayPaid: number;
  copayAppliedToDeductible: number;
  deductiblePaid: number;
  coinsurancePaid: number;
  coinsuranceEligibleAmount: number;
  coinsuranceRateApplied: number | null;
  appliedToDeductible: number;
  deductibleBalanceAfter: number;
  oopmBalanceAfter: number;
  oopmReachedThisBill: boolean;
  deductibleMetThisBill: boolean;
  note: string;
}

export interface LedgerTotals {
  totalBilled: number;
  totalPatientPaid: number;
  totalInsurerPaid: number;
  finalDeductibleBalance: number;
  finalOopmBalance: number;
}

export const DEFAULT_PLAN: PlanConfig = {
  deductible: 1500,
  coinsuranceRate: 20,
  oopMax: 6000,
  defaultCopay: 30,
  startingDeductibleSpent: 0,
  startingOopmSpent: 0,
  copayCountsTowardDeductible: true,
};
