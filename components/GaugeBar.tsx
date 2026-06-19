"use client";

import { formatCurrency } from "@/lib/calculator";

interface GaugeBarProps {
  label: string;
  caption: string;
  spent: number;
  max: number;
  metLabel: string;
}

export default function GaugeBar({ label, caption, spent, max, metLabel }: GaugeBarProps) {
  const pct = max > 0 ? Math.min((spent / max) * 100, 100) : 0;
  const isMet = max > 0 && spent >= max;

  return (
    <div className="rounded-sm border border-line bg-paper-raised px-5 py-4 shadow-ledger">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-base text-ink">{label}</h3>
        {isMet ? (
          <span className="rounded-full bg-covered-soft px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide text-covered">
            {metLabel}
          </span>
        ) : (
          <span className="font-mono text-xs text-muted">{pct.toFixed(0)}%</span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-muted">{caption}</p>

      <div className="gauge-ticks relative mt-3 h-3 w-full overflow-hidden rounded-full bg-[#E7EAE3]">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ease-out ${
            isMet ? "bg-covered" : "bg-owe"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-2 flex items-baseline justify-between font-mono tabular text-sm">
        <span className="text-ink">{formatCurrency(spent)}</span>
        <span className="text-muted">of {formatCurrency(max)}</span>
      </div>
    </div>
  );
}
