# Procurement Router

> Don't buy a fixed number of answers. Buy **just enough** — one miner when the question is easy, more only when miners disagree — and prove it with a published benchmark: **cost per verified correct answer**.

- **Hackathon:** Telegraph Season II (Nov 1 – Dec 1, 2026)
- **Mission:** 10 Model Economy, Route 2 — "Procurement, not selection" (bounties issue #198; no visible app on that route on 2026-11-25)
- **Network:** Ethereum Sepolia testnet. Testnet results are labelled as testnet.

## The problem
Agents either always buy one answer (cheap, sometimes wrong) or always buy several (reliable, wasteful). There's no evidence-based policy for *how much intelligence to buy per question*.

## What it does
Given a question set and a budget, the router runs buying **policies** against live Telegraph miners and scores them against ground truth:
| Policy | Behaviour |
|---|---|
| `single` | Buy top-ranked miner only |
| `fixed3` | Always buy 3, take median/majority |
| `adaptive` (ours) | Buy 1; buy a 2nd; stop if they agree within tolerance; else buy a 3rd (up to cap) |

Output: accuracy, total spend, **cost per verified correct answer**, and a Pareto table (cost vs accuracy). Differs from budget-cap tools (e.g. plumb): this decides *how many miners to buy per question*, not just a spend ceiling.

## Intents used (benchmark on Deterministic intents so ground truth exists)
| Intent | Class | Ground truth |
|---|---|---|
| `CRYPTO_PRICE_USD` (child of `CRYPTO_PRICE`) | Deterministic | Public reference API at same timestamp |
| `FX_NOW_EUR` / similar (child of `FX_NOW`) | Deterministic | ECB/other public reference |
| (stretch) `WEATHER_CHECK_*` | Deterministic | — |

Judgment intents (`LLM_OUTPUT_EVALUATION`, `TASK_EXECUTION_QUALITY`) are a stretch only; do **not** use them for the headline benchmark.

## How this one project is eligible for all 3 tracks
| Track | Our entry | Evidence |
|---|---|---|
| **1. Apps & Agents** | The router: autonomous paid purchases via `/engine/v1/ask/{minerId}` and `/engine/v1/ask`, policy comparison, published benchmark | Receipts, per-policy ledger, results table, demo video |
| **2. Miners / Providers** | A small deterministic miner on an intent with **few active miners** (choose after checking `/engine/v1/intents/{INTENT}/miners`; do not enter the crowded 59-miner price intent) | Registration id, activation status, sample calls |
| **3. Evaluators** | A truth-source YAML (public no-auth API) for the **same** intent, from a different source than our miner | Eval-pool submission status |

Honesty rules: provider traffic from our own router = *internal testing*. Intents with existing evaluator packs by other teams (see md crowding section) should be avoided for Track 3 if possible.

## Run (target)
```bash
npm install
cp .env.example .env.local
npm run dev
curl -X POST localhost:3000/api/benchmark -d '{"intent":"CRYPTO_PRICE_USD","questions":20,"budgetUsd":2}'
curl localhost:3000/api/results
```

## Known limitations
- Testnet; small sample sizes (state N and confidence honestly).
- API-key path limited to 30 req/min; wallet/escrow path preferred for benchmark.
- Ground-truth APIs have their own latency; tolerance windows documented.

## Submission links (fill in)
- Demo video: _ · Public updates (3+ dates): _ · Anjoman listing: _ · Results post: _
