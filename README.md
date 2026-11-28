# Just-Enough

**Buy only as many answers as you need.** Just-Enough is a procurement router for the Telegraph miner network. It benchmarks buying policies against ground truth and reports the metric that matters: **cost per verified correct answer**.

- **Event:** Telegraph Hackathon Season II
- **Mission:** 10 Model Economy, Route 2 (procurement, not selection)
- **Network:** Ethereum Sepolia testnet. Results from testnet or mock mode are labelled as such.

## Why

Agents either always buy one answer (cheap, sometimes wrong) or always buy several (reliable, wasteful). There is no evidence-based policy for how much to buy per question. Just-Enough measures it.

## Policies

| Policy | Behaviour |
|---|---|
| `single` | Buy the top-ranked miner only |
| `fixed3` | Always buy three and take the median |
| `adaptive` | Buy two; buy a third only if they disagree beyond tolerance |

Each run is graded against a public reference value fetched at question time. Output: accuracy, total spend, average miners bought, and cost per verified correct answer.

## Application

| Page | Purpose |
|---|---|
| `/` | Landing page |
| `/dashboard` | Run a benchmark, compare policies, cost-per-correct chart |
| `/runs` | Every policy run with error versus ground truth |
| `/miners` | Ranked miners for any intent |
| `/system` | Configuration health |

## API

| Route | Method | Description |
|---|---|---|
| `/api/benchmark` | POST | Run all policies. Body: `{ questions, budgetUsd, tolBps, currencies }` |
| `/api/results` | GET | Latest summaries and raw runs |
| `/api/miners?intent=FX_NOW_EUR` | GET | Ranked miners for an intent |
| `/api/miner/ssl-verification` | POST | Provider endpoint (miner track) |
| `/api/health` | GET | Config check, no secrets |

## Getting started

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

Run a benchmark from the dashboard, or:

```bash
curl -X POST localhost:3000/api/benchmark \
  -H 'content-type: application/json' \
  -d '{"questions":6,"budgetUsd":1}'
curl localhost:3000/api/results
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PAYMENT_MODE` | `mock` | `mock`, `escrow` or `apikey` |
| `TELEGRAPH_NODE` | devnode URL | Telegraph node |
| `ANJOMAN_API_KEY` | empty | Required for `apikey` mode |
| `AGENT_PRIVATE_KEY` | empty | Throwaway testnet key for `escrow` mode |
| `BUDGET_USD` | `1` | Hard spend cap per run |
| `ASK_TIMEOUT_MS` | `20000` | Per-miner timeout |

## Scripts

```bash
npm test      # unit tests (policies, agreement, escrow, SSL check)
npm run lint
npm run build
```

## Project structure

```
app/            Next.js App Router: pages and API routes
components/     UI components
lib/            policies, benchmark, escrow rail, Telegraph client, ground truth
scripts/        live escrow and funding scripts
test/           unit tests
data/           benchmark results (JSON)
```

## Limitations

- Testnet and mock results are not production evidence. Sample sizes are small.
- The API-key path is limited to 30 requests per minute; escrow is preferred for benchmarks.
- Ground-truth APIs have their own latency; tolerance windows are documented in `ARCHITECTURE.md`.

See also `PLAN.md` and `ARCHITECTURE.md`.
