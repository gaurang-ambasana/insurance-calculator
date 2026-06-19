"use client";

import { LedgerTotals } from "@/lib/types";
import { formatCurrency } from "@/lib/calculator";

export default function SummaryFooter({ totals }: { totals: LedgerTotals }) {
  return (
    <div>
      <div className="tear-edge" aria-hidden="true" />
      <div className="rounded-b-sm border border-t-0 border-line bg-ink px-5 py-4 text-paper">
        <div className="flex items-baseline justify-between font-display text-base">
          <span>Total billed</span>
          <span className="font-mono tabular">{formatCurrency(totals.totalBilled)}</span>
        </div>
        <div className="mt-2 flex items-baseline justify-between text-sm">
          <span className="text-[#9FB0AC]">Paid by you</span>
          <span className="font-mono tabular text-[#E8B7A3]">
            {formatCurrency(totals.totalPatientPaid)}
          </span>
        </div>
        <div className="mt-1 flex items-baseline justify-between text-sm">
          <span className="text-[#9FB0AC]">Paid by insurer</span>
          <span className="font-mono tabular text-[#8FC7B8]">
            {formatCurrency(totals.totalInsurerPaid)}
          </span>
        </div>
      </div>
    </div>
  );
}
