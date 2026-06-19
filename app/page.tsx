"use client";

import { useMemo, useState } from "react";
import { Bill, DEFAULT_PLAN, PlanConfig } from "@/lib/types";
import { processLedger } from "@/lib/calculator";
import PlanSetupForm from "@/components/PlanSetupForm";
import GaugeBar from "@/components/GaugeBar";
import BillForm from "@/components/BillForm";
import BillLedger from "@/components/BillLedger";
import SummaryFooter from "@/components/SummaryFooter";

export default function Home() {
  const [plan, setPlan] = useState<PlanConfig>(DEFAULT_PLAN);
  const [bills, setBills] = useState<Bill[]>([]);

  const { results, totals } = useMemo(() => processLedger(plan, bills), [plan, bills]);

  function addBill(bill: Bill) {
    setBills((prev) => [...prev, bill]);
  }

  function removeBill(id: string) {
    setBills((prev) => prev.filter((b) => b.id !== id));
  }

  function resetSession() {
    setBills([]);
    setPlan(DEFAULT_PLAN);
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-8">
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
          Health coverage · estimate only
        </p>
        <h1 className="mt-2 font-display text-4xl text-ink sm:text-5xl">Coverage Ledger</h1>
        <p className="mt-3 max-w-xl text-sm text-muted">
          Add each medical bill as it comes in. The ledger applies your copay, deductible,
          coinsurance, and out-of-pocket max in order — the same way your insurer would — so
          you can see exactly what you owe and what they cover, bill by bill.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="lg:sticky lg:top-10 lg:self-start">
          <PlanSetupForm plan={plan} onChange={setPlan} onReset={resetSession} />
        </aside>

        <section className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <GaugeBar
              label="Deductible"
              caption="What you've paid before coinsurance kicks in"
              spent={totals.finalDeductibleBalance}
              max={plan.deductible}
              metLabel="Met"
            />
            <GaugeBar
              label="Out-of-pocket max"
              caption="Once full, your insurer pays 100%"
              spent={totals.finalOopmBalance}
              max={plan.oopMax}
              metLabel="Reached"
            />
          </div>

          <BillForm plan={plan} onAdd={addBill} />

          <div>
            <BillLedger bills={bills} results={results} onRemove={removeBill} />
            {bills.length > 0 && <SummaryFooter totals={totals} />}
          </div>
        </section>
      </div>

      <footer className="mt-10 border-t border-dashed border-line pt-4 text-xs text-muted">
        This is a simplified estimate for planning purposes — it isn't an Explanation of
        Benefits. Actual claims depend on your insurer's specific rules, network status, and
        plan documents.
      </footer>
    </main>
  );
}
