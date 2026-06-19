"use client";

import { useState } from "react";
import { Bill, PlanConfig } from "@/lib/types";

interface BillFormProps {
  plan: PlanConfig;
  onAdd: (bill: Bill) => void;
}

export default function BillForm({ plan, onAdd }: BillFormProps) {
  const [description, setDescription] = useState("");
  const [billedAmount, setBilledAmount] = useState<number | "">("");
  const [hasCopay, setHasCopay] = useState(false);
  const [copayAmount, setCopayAmount] = useState<number>(plan.defaultCopay);

  const canSubmit = typeof billedAmount === "number" && billedAmount > 0;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    onAdd({
      id: crypto.randomUUID(),
      description: description.trim() || "Medical bill",
      billedAmount: billedAmount as number,
      hasCopay,
      copayAmount,
    });
    setDescription("");
    setBilledAmount("");
    setHasCopay(false);
    setCopayAmount(plan.defaultCopay);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-sm border border-line bg-paper-raised p-5 shadow-ledger"
    >
      <h2 className="font-display text-lg text-ink">Add a bill</h2>
      <p className="mt-1 text-xs text-muted">
        Bills are applied in the order you add them — each one updates the totals below.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
        <label className="block">
          <span className="block font-display text-sm text-ink">Description</span>
          <input
            type="text"
            placeholder="e.g. Urgent care visit"
            className="mt-1.5 w-full rounded-sm border border-line bg-paper-raised px-3 py-2 text-sm text-ink outline-none focus:border-ink"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="block font-display text-sm text-ink">Billed amount</span>
          <div className="mt-1.5 flex items-center rounded-sm border border-line bg-paper-raised px-3 py-2 focus-within:border-ink">
            <span className="mr-1 font-mono text-sm text-muted">$</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              placeholder="0.00"
              className="w-full bg-transparent font-mono tabular text-sm text-ink outline-none"
              value={billedAmount}
              onChange={(e) =>
                setBilledAmount(e.target.value === "" ? "" : e.target.valueAsNumber)
              }
            />
          </div>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-dashed border-line pt-4">
        <label className="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            checked={hasCopay}
            onChange={(e) => setHasCopay(e.target.checked)}
            className="h-4 w-4 rounded-sm border-line accent-ink"
          />
          This service uses a copay
        </label>

        {hasCopay && (
          <label className="block">
            <span className="block text-xs text-muted">Copay amount</span>
            <div className="mt-1 flex items-center rounded-sm border border-line bg-paper-raised px-3 py-1.5 focus-within:border-ink">
              <span className="mr-1 font-mono text-sm text-muted">$</span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                className="w-28 bg-transparent font-mono tabular text-sm text-ink outline-none"
                value={copayAmount}
                onChange={(e) => setCopayAmount(e.target.valueAsNumber || 0)}
              />
            </div>
          </label>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="ml-auto rounded-sm bg-ink px-4 py-2 font-display text-sm text-paper transition-colors disabled:cursor-not-allowed disabled:opacity-30"
        >
          Add to ledger
        </button>
      </div>
    </form>
  );
}
