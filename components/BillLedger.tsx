"use client";

import { Bill, BillResult } from "@/lib/types";
import { formatCurrency } from "@/lib/calculator";

interface BillLedgerProps {
  bills: Bill[];
  results: BillResult[];
  onRemove: (id: string) => void;
}

export default function BillLedger({ bills, results, onRemove }: BillLedgerProps) {
  if (bills.length === 0) {
    return (
      <div className="rounded-sm border border-dashed border-line bg-paper-raised/60 p-8 text-center">
        <p className="font-display text-base text-ink">No bills yet</p>
        <p className="mt-1 text-sm text-muted">
          Add a bill above to see how it splits between you and your insurer.
        </p>
      </div>
    );
  }

  const resultById = new Map(results.map((r) => [r.billId, r]));

  return (
    <div className="rounded-sm border border-line bg-paper-raised shadow-ledger">
      <div className="grid grid-cols-[1fr_auto_auto_auto_28px] gap-3 border-b border-line px-5 py-2.5 text-xs uppercase tracking-wide text-muted">
        <span>Service</span>
        <span className="text-right">Billed</span>
        <span className="text-right text-owe">You pay</span>
        <span className="text-right text-covered">Insurer pays</span>
        <span />
      </div>

      <ul>
        {bills.map((bill, i) => {
          const r = resultById.get(bill.id);
          if (!r) return null;
          return (
            <li
              key={bill.id}
              className={`grid grid-cols-[1fr_auto_auto_auto_28px] items-start gap-3 px-5 py-3 ${
                i !== bills.length - 1 ? "border-b border-dashed border-line" : ""
              }`}
            >
              <div>
                <p className="text-sm text-ink">{bill.description}</p>
                <p className="mt-0.5 text-xs text-muted">{r.note}</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
                  {r.copayPaid > 0 && (
                    <span>
                      Copay: {formatCurrency(r.copayPaid)}
                      {r.copayAppliedToDeductible > 0 ? " (counts toward deductible)" : ""}
                    </span>
                  )}
                  {r.deductiblePaid > 0 && (
                    <span>Deductible: {formatCurrency(r.deductiblePaid)}</span>
                  )}
                  {r.coinsuranceRateApplied !== null && (
                    <span>
                      Coinsurance: {r.coinsuranceRateApplied}% of{" "}
                      {formatCurrency(r.coinsuranceEligibleAmount)}{" "}
                      {r.oopmReachedThisBill ? "(OOP max capped) = " : "= "}
                      {formatCurrency(r.coinsurancePaid)}
                    </span>
                  )}
                  <span>Insurer: {formatCurrency(r.insurerPaid)}</span>
                </div>
              </div>
              <span className="text-right font-mono tabular text-sm text-ink">
                {formatCurrency(bill.billedAmount)}
              </span>
              <span className="text-right font-mono tabular text-sm font-medium text-owe">
                {formatCurrency(r.patientPaid)}
              </span>
              <span className="text-right font-mono tabular text-sm font-medium text-covered">
                {formatCurrency(r.insurerPaid)}
              </span>
              <button
                type="button"
                onClick={() => onRemove(bill.id)}
                aria-label={`Remove ${bill.description}`}
                className="justify-self-end text-muted hover:text-owe"
              >
                ✕
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
