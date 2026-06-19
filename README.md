# Coverage Ledger

A frontend-only health insurance cost calculator built with **Next.js 16**, **React 19**, and **TypeScript**. Models real insurance math to estimate out-of-pocket costs. No backend, no API calls — everything runs in the browser.

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Then open http://localhost:3000

## 📋 Implementation Overview

**Coverage Ledger** is a clinical health insurance calculator that simulates how insurance companies apply deductibles, coinsurance, copays, and out-of-pocket maximums to medical bills.

### Key Features

- **Plan Configuration** — Set deductible, coinsurance rate (%), OOPM, default copay, and toggle whether copay counts toward deductible
- **Bill Ledger** — Add medical bills sequentially; each bill updates totals in real-time
- **Traceable Math** — Applies the configured simplified rules in a consistent order
- **Visual Progress** — Gauge bars show deductible and OOPM progress
- **Isolated Calculator** — Business logic is testable independently of the UI
- **Flexible Copay Logic** — Toggle whether copay amounts apply to your deductible

### Insurance Model

You configure a plan once, then add bills in chronological order. Each bill is processed through this logic:

1. **OOPM Already Met?** → Insurer pays bill in full
2. **Copay?** → Subscriber pays the fixed copay first; it may count toward the deductible (configurable)
3. **Remaining Bill** → Subscriber pays the remaining deductible in full
4. **Deductible Met?** → Only the amount left after the deductible is met is split by coinsurance
5. **OOPM Cap?** → Whatever the subscriber would owe is capped; insurer absorbs anything past the cap

## 📊 Insurance Calculation Flow

```mermaid
flowchart TD
    A["User configures<br/>insurance plan"] --> B["User adds medical<br/>bills one by one"]
    B --> C{"OOPM already<br/>met?"}
    C -->|Yes| D["Insurer pays 100%"]
    C -->|No| E{"Copay bill?"}
    E -->|Yes| F["Apply fixed copay<br/>then process remainder"]
    E -->|No| G{"Deductible<br/>remaining?"}
    G -->|Yes| H["Apply deductible<br/>first"]
    G -->|No| I["Apply coinsurance<br/>% to bill"]
    F --> J{"Copay counts toward<br/>deductible?"}
    J -->|Yes| K["Add copay to<br/>deductible total"]
    J -->|No| L["Copay doesn't count<br/>toward deductible"]
    H --> M["Cap patient<br/>amount by OOPM"]
    I --> M
    K --> G
    L --> G
    D --> N["Display results<br/>& update ledger"]
    M --> N
    N --> O{"More bills<br/>to add?"}
    O -->|Yes| B
    O -->|No| P["Session complete"]
```

## 📁 Project Structure

```
app/
  ├── layout.tsx              Root layout with globals.css, Tailwind setup
  ├── page.tsx                Main Home component — state manager, renders all sections
  └── globals.css             Tailwind + custom utilities

components/
  ├── PlanSetupForm.tsx       Plan config inputs (deductible, coinsurance, OOPM, copay, copay deductible toggle)
  ├── BillForm.tsx            Add new bills with description, amount, copay toggle
  ├── BillLedger.tsx          Table of processed bills with breakdown per bill
  ├── GaugeBar.tsx            Visual progress bar for deductible & OOPM
  └── SummaryFooter.tsx       Totals row (total billed, patient paid, insurer paid)

lib/
  ├── types.ts                TypeScript interfaces & DEFAULT_PLAN
  │   ├── PlanConfig          Deductible, coinsurance %, OOPM, copay, starting balances
  │   ├── Bill                Description, amount, copay flag, copay amount
  │   ├── BillResult          per-bill breakdown (patient/insurer paid, balances, notes)
  │   └── LedgerTotals        Session totals
  └── calculator.ts           Pure calculation engine
      ├── processBill()       Process a single bill, update accumulators
      └── processLedger()     Process all bills, return results & totals

Configuration
  ├── tsconfig.json           TypeScript strict mode + Next.js paths
  ├── tailwind.config.ts      Theme, custom utilities, typography scale
  ├── postcss.config.js       Tailwind + autoprefixer
  └── next.config.js          Next.js config

```

## 🔧 Tech Stack

| Layer | Tech |
|-------|------|
| **Framework** | Next.js 16 (App Router, Turbopack) |
| **Language** | TypeScript 6.0 |
| **UI Library** | React 19 |
| **Styling** | Tailwind CSS 3.4 (with PostCSS) |
| **Node** | 25.2+ |

## 🧮 Core Logic

All insurance math lives in `lib/calculator.ts`:

- **`processBill(plan, accumulated, bill)`** — Processes one bill against a plan with running accumulator state
  - Applies an optional fixed copay first
  - Applies the remaining deductible, then coinsurance to the eligible remainder
  - Caps by OOPM remaining
  - Returns detailed breakdown + explanation note
  
- **`processLedger(plan, bills)`** — Processes all bills sequentially
  - Returns array of `BillResult` and `LedgerTotals`
  - Safe for memoization (pure function)

## 🎨 UI Components

| Component | Purpose |
|-----------|---------|
| **PlanSetupForm** | Number inputs for deductible, coinsurance %, OOPM, default copay, and starting balances + toggle to control whether copay counts toward deductible |
| **BillForm** | Text input for description, number input for billed amount, toggle for copay, and conditional copay amount field |
| **BillLedger** | Table showing copay, deductible, coinsurance base/rate, subscriber payment, insurer payment, and explanation per bill |
| **GaugeBar** | Visual progress bar, shows spent vs. max, indicates when threshold is met |
| **SummaryFooter** | Summary row with totals: total billed, total patient paid, total insurer paid, final balances |

## 💾 State Management

- **`plan: PlanConfig`** — User's insurance plan settings (React state in Home)
- **`bills: Bill[]`** — List of added medical bills (React state in Home)
- **`results` & `totals`** — Computed via `useMemo(processLedger(plan, bills), [plan, bills])`
  - Recalculates when plan or bills change
  - Prevents unnecessary recalculations

## ⚠️ Important Notes

- **Estimate only** — This is a simplified planning tool, not a real Explanation of Benefits
- **Actual insurers may** apply network status, plan-specific exclusions, service-category rules, or other modifiers this tool doesn't model
- **In-memory only** — No localStorage, no backend; refreshing clears your session
- **Floating-point safety** — Calculator rounds to cents to avoid floating-point drift

## 📝 Notes on the Math

The calculator prioritizes **accuracy** and **traceability**:

- Each `BillResult` includes a `note` explaining what rules applied
- The model is a planning estimate; actual copay, deductible, and coinsurance interactions vary by plan
- A copay is not the full resolution of a bill. The fixed copay is applied first, then the rest of the bill is subject to the remaining deductible and, once met, coinsurance.
- Each result records copay, deductible, coinsurance base/rate, subscriber payment, and insurer payment.
- All values rounded to cents to prevent floating-point errors
