import assert from "node:assert/strict";
import test from "node:test";
import { processLedger } from "./calculator";
import { Bill, DEFAULT_PLAN, PlanConfig } from "./types";

function calculate(planOverrides: Partial<PlanConfig>, billOverrides: Partial<Bill> = {}) {
  const plan = { ...DEFAULT_PLAN, ...planOverrides };
  const bill: Bill = {
    id: "bill-1",
    description: "Test bill",
    billedAmount: 1000,
    hasCopay: true,
    copayAmount: 30,
    ...billOverrides,
  };
  return processLedger(plan, [bill]).results[0]!;
}

test("subscriber pays copay and the rest while deductible is not met", () => {
  const result = calculate({ deductible: 1500, coinsuranceRate: 20 });
  assert.equal(result.copayPaid, 30);
  assert.equal(result.copayAppliedToDeductible, 30);
  assert.equal(result.deductiblePaid, 970);
  assert.equal(result.coinsurancePaid, 0);
  assert.equal(result.patientPaid, 1000);
  assert.equal(result.insurerPaid, 0);
});

test("applies coinsurance to the remainder after completing the deductible", () => {
  const result = calculate({
    deductible: 1500,
    startingDeductibleSpent: 1400,
    coinsuranceRate: 20,
  });
  assert.equal(result.copayPaid, 30);
  assert.equal(result.copayAppliedToDeductible, 30);
  assert.equal(result.deductiblePaid, 70);
  assert.equal(result.coinsuranceEligibleAmount, 900);
  assert.equal(result.coinsurancePaid, 180);
  assert.equal(result.patientPaid, 280);
  assert.equal(result.insurerPaid, 720);
});

test("does not reduce the deductible by the copay when the plan excludes it", () => {
  const result = calculate({
    deductible: 1500,
    startingDeductibleSpent: 1400,
    coinsuranceRate: 20,
    copayCountsTowardDeductible: false,
  });
  assert.equal(result.copayPaid, 30);
  assert.equal(result.copayAppliedToDeductible, 0);
  assert.equal(result.deductiblePaid, 100);
  assert.equal(result.coinsuranceEligibleAmount, 870);
  assert.equal(result.coinsurancePaid, 174);
  assert.equal(result.patientPaid, 304);
  assert.equal(result.insurerPaid, 696);
});

test("applies copay plus coinsurance when deductible was already met", () => {
  const result = calculate({
    deductible: 1500,
    startingDeductibleSpent: 1500,
    coinsuranceRate: 20,
  });
  assert.equal(result.copayPaid, 30);
  assert.equal(result.deductiblePaid, 0);
  assert.equal(result.coinsuranceEligibleAmount, 970);
  assert.equal(result.coinsurancePaid, 194);
  assert.equal(result.patientPaid, 224);
  assert.equal(result.insurerPaid, 776);
});

test("caps the component breakdown at the remaining out-of-pocket maximum", () => {
  const result = calculate({
    deductible: 1500,
    startingDeductibleSpent: 1500,
    oopMax: 6000,
    startingOopmSpent: 5900,
    coinsuranceRate: 20,
  });
  assert.equal(result.copayPaid, 30);
  assert.equal(result.coinsurancePaid, 70);
  assert.equal(result.patientPaid, 100);
  assert.equal(result.insurerPaid, 900);
  assert.equal(result.oopmReachedThisBill, true);
});
