<div align="center">

# Just-Enough

**Buy only as many answers as you need.**

Just-Enough is a procurement router for the Telegraph miner network. It benchmarks buying policies against a public ground truth and reports the metric that matters: **cost per verified correct answer**.

![Network](https://img.shields.io/badge/Ethereum-Sepolia%20testnet-7C5CFF)
![Framework](https://img.shields.io/badge/Next.js-App%20Router-111111)
![Language](https://img.shields.io/badge/TypeScript-strict-363636)
![Tests](https://img.shields.io/badge/tests-17%20passing-0F9D63)
![Track](https://img.shields.io/badge/Telegraph%20Season%20II-Mission%2010%20Model%20Economy-7C5CFF)

[Demo video](https://youtu.be/9FXMwIvaqvY) · [Hackathon rules](https://hackathon.telegraphprotocol.com/rules) · [Mission issue #198](https://github.com/telegraphprotocol/bounties/issues/198) · [Anjoman](https://anjoman.ai)

</div>

---

## Demo video

[![Just-Enough demo video](https://img.youtube.com/vi/9FXMwIvaqvY/hqdefault.jpg)](https://youtu.be/9FXMwIvaqvY)

Watch on YouTube: https://youtu.be/9FXMwIvaqvY

---

## Why Just-Enough

An agent that needs an answer can always buy one more. Nobody measures when that is worth it.

| Problem | Just-Enough's answer |
|---|---|
| Buying one answer is cheap but sometimes wrong | Test it: grade every answer against a public reference. |
| Buying several is reliable but wasteful | Test that too, at the same questions, with the same money. |
| Is there a smarter middle? | An **adaptive** policy buys a third answer only when the first two disagree. Measure whether it pays off. |
| Which miners earn their price? | Every paid answer is kept with its receipt, so accuracy and spend can be broken down per miner. |

## How it works

### System overview

```mermaid
flowchart LR
    subgraph Input["Questions"]
        Q["FX questions<br/>EUR, CAD, SEK"]
        GT["Ground truth<br/>Frankfurter (ECB)"]
    end

    subgraph App["Just-Enough (Next.js)"]
        RUN["benchmark.ts<br/>run every policy on every question"]
        POL["policies.ts<br/>single, fixed3, adaptive"]
        GUARD["Budget guard<br/>stop before overspending"]
        SUM["Summaries<br/>accuracy, spend, cost per correct"]
        STORE["store.ts<br/>results.json"]
        UI["Dashboard, runs, miners"]
    end

    subgraph TG["Telegraph network (Sepolia)"]
        NODE["Telegraph node<br/>ranked miners per intent"]
        MIN["Miners<br/>FX_NOW_*"]
    end

    Q --> RUN
    GUARD --> RUN
    RUN --> POL
    POL -->|"paid ask + receipt"| NODE --> MIN
    GT --> RUN
    RUN --> SUM --> STORE --> UI
```

### The three policies

```mermaid
flowchart TD
    subgraph single
        S1["Buy the top-ranked miner"] --> S2["Use its answer"]
    end
    subgraph fixed3
        F1["Buy three miners"] --> F2["Take the median"]
    end
    subgraph adaptive
        A1["Buy two miners"] --> A2{"Agree within<br/>tolerance?"}
        A2 -- yes --> A3["Use the mean<br/>2 answers paid"]
        A2 -- no --> A4["Buy a third<br/>and take the median"]
    end
```

| Policy | Behaviour |
|---|---|
| `single` | Buy the top-ranked miner only |
| `fixed3` | Always buy three and take the median |
| `adaptive` | Buy two. Buy a third only if they disagree beyond tolerance. Take the median |

Each policy can try a few more miners if one fails to answer, up to a cap of four.

### One benchmark question

```mermaid
sequenceDiagram
    autonumber
    participant B as Benchmark
    participant G as Ground truth
    participant N as Telegraph node
    participant M as Miners

    B->>G: Reference rate (for example USD to EUR)
    B->>N: Ranked miners for FX_NOW_EUR
    loop for each policy
        B->>B: Check budget before paying
        B->>M: Paid ask(s) chosen by the policy
        M-->>B: Value + receipt hash
        B->>B: Compare final value with the reference
    end
    B->>B: Record error, correctness, cost
```

An answer is **correct** when it is within the tolerance of the reference (default 100 basis points, 1%).

## Evidence from a real paid run

Real calls on Sepolia testnet through the Anjoman API, not mock mode. 12 questions across EUR, CAD and SEK, three policies each, graded against the ECB rate from Frankfurter. Total spend **$0.84**, one cent per answer, with a receipt hash on every purchase.

| Policy | Accuracy | Miners bought (avg) | Total spend | Cost per correct answer |
|---|---|---|---|---|
| `single` | 12 of 12 | 1 | $0.12 | **$0.010** |
| `fixed3` | 12 of 12 | 3 | $0.36 | $0.030 |
| `adaptive` | 12 of 12 | 3 | $0.36 | $0.030 |

All three were fully accurate here, so buying one top-ranked miner gave the same accuracy at a third of the cost.

### Why adaptive did not help

Adaptive only saves money when its first two answers usually agree. Here they never did, because one miner was wrong on every question:

| Miner | Paid asks | Within 1% of the truth | Spend |
|---|---|---|---|
| Atlas | 32 | 32 | $0.32 |
| VeriReceipt Deterministic | 16 | 16 | $0.16 |
| Gauge | 12 | 12 | $0.12 |
| VerifyWire FX Now | 24 | **0** | $0.24 |

VerifyWire FX Now returned the **inverse rate** (for example 1.0957 instead of 0.9127) every time. It took 29% of the spend and contributed nothing correct. The first two answers disagreed on every question, so adaptive escalated to three each time.

The lever here was not how many answers to buy, but **which miner to buy from**. A per-miner accuracy record that drops a miner after a few wrong answers would have cut this run's cost by about a third. That is the next thing to test, and it is not built yet.

### Run 2: same three currencies, a day later

A second paid run on Sepolia: 6 questions, three policies, **$0.42**, a receipt on every answer (kept in `seed/results-run2.json`). Combined with run 1, total paid spend is **$1.26**.

| Policy | Accuracy | Total spend | Cost per correct answer |
|---|---|---|---|
| `single` | 6 of 6 | $0.08 | $0.013 |
| `fixed3` | 6 of 6 | $0.20 | $0.033 |
| `adaptive` | 6 of 6 | $0.14 | $0.023 |

- **Adaptive saved money this time** ($0.14 against $0.20 for fixed3), because the first two miners usually agreed. In run 1 it saved nothing, because VerifyWire FX Now was wrong every time. That supports the finding: the lever is which miner you buy from, not how many answers.
- **The ranking moved between runs.** VerifyWire FX Now did not appear. TelegraphIntent was top ranked (6 of 6). The scorecard lists these changes.
- **CBR FX Now was paid 6 times ($0.06) and returned no usable answer.** The scorecard now labels a provider `drop` after three paid asks with no usable answer.

Limits are unchanged: three currencies, small samples, testnet. Only EUR, CAD and SEK have miners on the network, so a wider run was not possible.

### Limits of this evidence

Three currencies, 12 questions, one day, testnet. It shows the method works and surfaces real miner behaviour. It is not a general law about adaptive buying.

## Use cases covered

Just-Enough is built for **Mission 10, Model Economy (#198)**. It also covers Season II commercial use case **#22, Enterprise AI Performance & Economics Intelligence** (NVIDIA), with the part that exists today:

| What #22 asks for | What Just-Enough does |
|---|---|
| Measure competing providers on real workloads | Grades every paid answer against a public ground truth, per provider |
| Correctness, reliability, latency, cost per fulfilled task | `/scorecard` shows accuracy, answer rate, median and p95 latency, spend and cost per correct answer for each provider |
| Find where a cheaper specialist matches the best | A provider within 2 points of the best accuracy at a lower cost per correct answer is labelled `equal-for-less` |
| Stop paying for bad providers | A provider with enough graded answers and under 50% accuracy is labelled `drop`. The scorecard reports how much was spent on those |
| Continuously reassess | Each benchmark keeps the previous results. `/api/scorecard` lists providers whose verdict or accuracy changed |

On the real FX run, the scorecard labels Gauge best (12/12) and VerifyWire FX Now `drop` (0/24, $0.24 spent, 29% of the run).

Honest limits: this is a measurement and routing tool. It has **no NVIDIA-specific integration**, and it has only been measured on FX rates. Latency is end-to-end per paid call, as seen by the buyer. It works for any intent that has a checkable truth, but each new intent needs a ground-truth source.

## MCP server

`mcp/server.ts` is a stdio [MCP](https://modelcontextprotocol.io) server, so an agent (Claude Desktop, Claude Code and others) can use Just-Enough directly.

| Tool | Cost | What it does |
|---|---|---|
| `provider_scorecard` | free | Per-provider accuracy, answer rate, latency, spend, cost per correct answer, verdict, and changes since the previous run |
| `list_miners` | free | Ranked miners for an intent, such as `FX_NOW_EUR` |
| `run_benchmark` | **paid** | Runs the three buying policies. **Refuses unless `confirm_spend` is true.** Budget is capped by `BUDGET_USD` (default 0.5) |

```bash
npm run mcp      # starts the server on stdio; reads .env.local if present
```

```json
{ "mcpServers": { "just-enough": { "command": "npm", "args": ["run", "mcp", "--silent"], "cwd": "/path/to/just-enough" } } }
```

Without an `ANJOMAN_API_KEY` it runs in `mock` mode: no payments, fake numbers. The free tools never spend.

## Application

| Page | Purpose |
|---|---|
| `/` | Landing page |
| `/dashboard` | Run a benchmark, see the best policy, cost versus accuracy, and the policy summary |
| `/scorecard` | Provider economics: accuracy, reliability, latency, cost per correct answer, verdicts, and changes since the previous run |
| `/runs` | Every purchase: miner, value returned, error against the truth, receipt |
| `/miners` | Ranked miners for any intent |
| `/system` | Configuration health |

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

It runs out of the box in `mock` mode, which makes no payments and returns fake numbers (clearly not evidence). For real paid calls set `PAYMENT_MODE=apikey` and an `ANJOMAN_API_KEY`, or use `escrow` (see below).

### Try it

```bash
# Run a benchmark: 6 questions, hard cap of 1 dollar
curl -X POST localhost:3000/api/benchmark -H 'content-type: application/json' \
  -d '{"questions":6,"budgetUsd":1}'

# Read the latest summaries and raw runs
curl localhost:3000/api/results

# Which miners serve an intent, best ranked first
curl "localhost:3000/api/miners?intent=FX_NOW_EUR"
```

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/benchmark` | Run all policies. Body: `{ questions, budgetUsd, tolBps, currencies }` |
| GET | `/api/results` | Latest summaries and raw runs |
| GET | `/api/scorecard` | Per-provider economics and verdicts, plus changes since the previous run |
| GET | `/api/miners?intent=FX_NOW_EUR` | Ranked miners for an intent |
| GET | `/api/health` | Mode and configuration. No secrets |
| POST | `/api/miner/ssl-verification` | Provider endpoint: TLS certificate check for a public host |

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PAYMENT_MODE` | auto | `mock`, `apikey` or `escrow`. If unset: `apikey` when `ANJOMAN_API_KEY` is set, otherwise `mock` |
| `TELEGRAPH_NODE` | devnode URL | Telegraph node |
| `ANJOMAN_API_KEY` | empty | Required for `apikey` mode |
| `AGENT_PRIVATE_KEY` | empty | Throwaway testnet key, `escrow` mode only |
| `BUDGET_USD` | `1` in `.env.example` (`2` if unset) | Hard spend cap per run. A request can lower it but not raise it |
| `ASK_TIMEOUT_MS` | `20000` | Per-miner timeout |

The Anjoman API charges requests to an **escrow balance**, not your wallet. After claiming faucet USDC, deposit it into escrow in the Anjoman dashboard, or your calls stop with a $0.00 balance.

For `escrow` mode, `AGENT_PRIVATE_KEY=0x... node scripts/fund-escrow.ts [usdc]` mints test USDC, approves it and deposits it. It needs a little Sepolia ETH for gas.

## Project layout

```
app/            Next.js App Router
  (app)/        dashboard, runs, miners, system (shared sidebar shell)
  api/          benchmark, results, miners, health, miner/ssl-verification
components/     sidebar, shared UI, illustrations
lib/            policies, agree, benchmark, groundtruth, telegraph client, escrow rail, ssl, store
scripts/        fund-escrow, escrow-live, ssl-live
test/           unit tests (policies, agreement, escrow, SSL host validation)
data/           benchmark results (JSON, git-ignored)
seed/           real results shipped with the repo, shown on a fresh deploy
miner.yaml      provider manifest for the SSL endpoint
```

## Development

```bash
npm test          # 17 unit tests, mock mode, no spend
npm run lint
npm run build
```

## Provider endpoint

`/api/miner/ssl-verification` is a Telegraph provider for `SSL_VERIFICATION_CERT`. It performs a real TLS handshake against a public hostname using the system CA store and returns whether the certificate is valid. Hosts are validated, and IPs and internal names are rejected. The manifest is in `miner.yaml`. It is **built but not yet registered**, because it needs a public deploy URL.

## Deploying

Import the repo on Vercel. The only variable needed for real paid calls is `ANJOMAN_API_KEY`. Caps and defaults are set in code.

- **Mode:** With the key set, the app makes real paid calls. Without it, it runs in `mock` mode.
- **Storage:** Vercel's code folder is read-only, so runtime results are written to the temp folder, per instance and not permanent. A copy of the real results in `seed/` is shown until new ones are written.
- **Spend:** The API routes have no login. Anyone with the link can trigger paid calls, so keep the escrow balance small.

## Limitations

- Testnet only. Small sample: 12 questions, 3 currencies.
- The benchmark measures how much to buy and which miners are accurate on FX rates. It does not claim the result carries over to other intents.
- Ground truth comes from a public API with its own latency, so the tolerance window matters.
- Per-miner filtering is a proposed next step, not a built feature.
- The API-key path is rate limited to 30 requests per minute. Escrow is better for larger runs.
- No authentication on the app's API routes. Run it locally or behind your own access control.

## Stack

Next.js App Router, React, TypeScript, viem, lucide-react, the Telegraph and Anjoman APIs, Frankfurter.

---

Built for the [Telegraph Hackathon Season II](https://hackathon.telegraphprotocol.com), Mission 10 (Model Economy), Route 2: procurement, not selection. See `PLAN.md` and `ARCHITECTURE.md` for design notes.
