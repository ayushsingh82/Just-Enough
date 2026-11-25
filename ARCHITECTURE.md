# ARCHITECTURE — Procurement Router

Next.js (App Router, TS). **No UI work.** API routes + `lib/` + JSON-file store.

## Flow
```
questions (intent + params + groundTruth fetch)
        │
        ▼
 for each policy ∈ {single, fixed3, adaptive}:
     for each question:
         PolicyRunner ──► Telegraph direct asks (askMiner) ──► answers + receipts
         compare to GroundTruth ──► correct? cost?
        ▼
 Results aggregator ──► cost per verified correct answer, accuracy, Pareto table
```

## Modules (`lib/`)
| File | Responsibility |
|---|---|
| `telegraph.ts` | pay + `askMiner`, `listMiners(intent)`, receipt parsing, spend caps |
| `policies.ts` | `single`, `fixed3`, `adaptive` implementations (pure decision logic + injected `ask` fn → testable with mocks) |
| `agree.ts` | numeric agreement within `TOL_BPS`; median/majority |
| `groundtruth.ts` | fetch reference value at question time (public APIs) |
| `benchmark.ts` | run policies × questions with budget guard |
| `store.ts` | JSON append store in `data/` |
| `types.ts` | types below |

## Data structures
```ts
type Question = { id: string; intent: string; params: Record<string,unknown>; askedAt: string };
type Truth = { questionId: string; value: number; source: string; fetchedAt: string };
type Purchase = { minerId: string; costUsd: number; receiptHash: string; value?: number; ok: boolean; durationMs: number };
type PolicyRun = { policy: 'single'|'fixed3'|'adaptive'; questionId: string;
  purchases: Purchase[]; finalValue?: number; correct?: boolean; totalCostUsd: number };
type PolicySummary = { policy: string; n: number; accuracy: number; totalCostUsd: number;
  costPerCorrectUsd: number; avgMinersBought: number };
```

## Adaptive policy (pseudocode)
```
ranked = listMiners(intent) sorted by rank/price
a = ask(ranked[0]); b = ask(ranked[1])
if agree(a,b,TOL): return mean(a,b)            # cost: 2
c = ask(ranked[2]); return median(a,b,c)       # cost: 3
(optional: skip b when question flagged 'easy' after N agreements — documented as v2)
```
Guards: `MAX_SPEND_USD` per question, `BUDGET_USD` per run; abort before paying if exceeded; use distinct miners only.

## API routes
| Route | Method | Does |
|---|---|---|
| `/api/benchmark` | POST `{intent, questions, budgetUsd}` | Runs all policies, returns summaries |
| `/api/results` | GET | Latest summaries + raw runs |
| `/api/ledger` | GET | All purchases with receipts |
| `/api/miner/<intent>` | POST | **Our Provider endpoint** (Track 2) |
| `/api/health` | GET | Config check |

## Testing
- Unit tests for `agree`, `policies` using mock `ask` (free, deterministic).
- One integration script for a small paid run; save outputs under `data/evidence/`.

## Failure cases
Miner timeout; 429 rate limit (back off); 400 invalid_params (free); disagreement among all 3 (record as no-consensus); ground-truth fetch fails (exclude question, log).

## Config (`.env.local`)
```
TELEGRAPH_NODE=https://devnode.telegraphprotocol.com
PAYMENT_MODE=escrow|x402|apikey
AGENT_PRIVATE_KEY=0x...   # throwaway testnet key
MAX_SPEND_USD=0.05
BUDGET_USD=2
TOL_BPS=100
```

## Provider / Evaluator
Same pattern as Price-Error Hunter: `miner.yaml` + `/api/miner/<intent>` registered at anjoman.ai/dashboard/earn; `truth-source.yaml` uploaded to `/api/evalpool/submissions` with EIP-191 signature headers. Pick an intent with few miners and no existing evaluator pack.
