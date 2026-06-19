"use client";

import { PlanConfig } from "@/lib/types";

interface PlanSetupFormProps {
  plan: PlanConfig;
  onChange: (next: PlanConfig) => void;
  onReset: () => void;
}

interface FieldProps {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  min?: number;
  max?: number;
}

function Field({ label, hint, value, onChange, prefix, suffix, min = 0, max }: FieldProps) {
  return (
    <label className="block">
      <span className="block font-display text-sm text-ink">{label}</span>
      <span className="block text-xs text-muted">{hint}</span>
      <div className="mt-1.5 flex items-center rounded-sm border border-line bg-paper-raised px-3 py-2 focus-within:border-ink">
        {prefix && <span className="mr-1 font-mono text-sm text-muted">{prefix}</span>}
        <input
          type="number"
          inputMode="decimal"
          className="w-full bg-transparent font-mono tabular text-sm text-ink outline-none"
          value={Number.isFinite(value) ? value : 0}
          min={min}
          max={max}
          step="0.01"
          onChange={(e) => onChange(e.target.valueAsNumber)}
          onFocus={(e) => e.target.select()}
        />
        {suffix && <span className="ml-1 font-mono text-sm text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

export default function PlanSetupForm({ plan, onChange, onReset }: PlanSetupFormProps) {
  const set = <K extends keyof PlanConfig>(key: K, value: PlanConfig[K]) =>
    onChange({ ...plan, [key]: value });

  return (
    <div className="rounded-sm border border-line bg-paper-raised p-5 shadow-ledger">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-lg text-ink">Your plan</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs text-muted underline decoration-line decoration-1 underline-offset-2 hover:text-owe"
        >
          Reset session
        </button>
      </div>
      <p className="mt-1 text-xs text-muted">
        Enter the terms from your insurance card or Summary of Benefits.
      </p>

      <div className="mt-4 space-y-3">
        <Field
          label="Deductible"
          hint="What you pay before coinsurance starts"
          value={plan.deductible}
          onChange={(v) => set("deductible", Math.max(v || 0, 0))}
          prefix="$"
        />
        <Field
          label="Coinsurance"
          hint="Your share of the bill once the deductible is met"
          value={plan.coinsuranceRate}
          onChange={(v) => set("coinsuranceRate", Math.min(Math.max(v || 0, 0), 100))}
          suffix="%"
          max={100}
        />
        <Field
          label="Out-of-pocket max"
          hint="Once you reach this, the insurer pays 100%"
          value={plan.oopMax}
          onChange={(v) => set("oopMax", Math.max(v || 0, 0))}
          prefix="$"
        />
        <Field
          label="Typical copay"
          hint="Suggested default when a bill uses a copay"
          value={plan.defaultCopay}
          onChange={(v) => set("defaultCopay", Math.max(v || 0, 0))}
          prefix="$"
        />
        <label className="mt-3 flex items-center gap-2">
          <input
            type="checkbox"
            checked={plan.copayCountsTowardDeductible}
            onChange={(e) => set("copayCountsTowardDeductible", e.target.checked)}
            className="h-4 w-4 cursor-pointer"
          />
          <span className="font-display text-sm text-ink">Copay counts toward deductible</span>
        </label>
      </div>

      <div className="mt-5 border-t border-dashed border-line pt-4">
        <p className="font-display text-sm text-ink">Already spent this plan year</p>
        <p className="text-xs text-muted">Optional — if you're starting mid-year, not from zero.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Field
            label="Toward deductible"
            hint=""
            value={plan.startingDeductibleSpent}
            onChange={(v) => set("startingDeductibleSpent", Math.max(v || 0, 0))}
            prefix="$"
          />
          <Field
            label="Toward OOPM"
            hint=""
            value={plan.startingOopmSpent}
            onChange={(v) => set("startingOopmSpent", Math.max(v || 0, 0))}
            prefix="$"
          />
        </div>
      </div>
    </div>
  );
}
