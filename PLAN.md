# PLAN — Procurement Router (today = Nov 25; deadline Dec 1 23:59 UTC)

## Day by day
- [ ] **Nov 25** — Anjoman sign-in, faucet, one paid `/engine/v1/ask`. List miners per candidate intent (`/engine/v1/intents/{INTENT}/miners`) incl. prices & counts. `/claim` issue #198. **Update #1** (problem + benchmark plan; disclose hackathon + prize).
- [ ] **Nov 26** — `lib/telegraph.ts` (shared pattern with Price-Error Hunter — copy, don't depend), `lib/policies.ts`, `lib/groundtruth.ts`.
- [ ] **Nov 27** — Benchmark runner + ledger + results aggregation. Dry-run with mocks (free), then small paid run (~20 questions).
- [ ] **Nov 28** — Full paid benchmark (stay under rate limit & budget). Provider + truth-source (only if router works). **Update #2** with first real numbers.
- [ ] **Nov 29** — Analyse: cost vs accuracy per policy; write tutorial "How to buy just enough intelligence on Telegraph".
- [ ] **Nov 30** — Demo video, Anjoman listing, `/submit` on #198, **update #3** (results + limitations).
- [ ] **Dec 1** — Official H2 form before 23:59 UTC.

## Cut line
(1) paid adaptive router + benchmark with receipts → (2) docs/video/updates → (3) provider → (4) evaluator.

## Submission checklist
Same as Price-Error Hunter PLAN (Section 8): details, 2–5 min demo, run steps, evidence, summary + 5 commercial answers, update links, showcase permission, star bounties repo.

## Status (2026-11-25, evening)
- [x] Backend: `lib/{types,agree,policies,telegraph,groundtruth,benchmark,store}.ts`; API: `/api/health`, `/api/miners?intent=`, `/api/benchmark` (POST), `/api/results`
- [x] 7 unit tests pass (`npm test`); typecheck clean; API runs in `PAYMENT_MODE=mock` (mock numbers are NOT evidence)
- [x] Live free call works: `/api/miners?intent=FX_NOW_EUR` → 20 active miners (FX_NOW_* are Deterministic)
- [ ] First real paid run: set `ANJOMAN_API_KEY` (anjoman.ai/dashboard/api-keys, deposit first), `PAYMENT_MODE=apikey`
- [ ] Verify live reply shape: response field assumed `rate` (from FX_NOW schema); receipt field `receipt.receipt_hash`/`amount_uusdc` (from docs)
- [ ] Miner ranking: currently list order from `/miners`; replace with real ranking endpoint if found
- [ ] Provider + truth-source (Tracks 2/3)
- [x] Escrow rail (`lib/escrow.ts`, `PAYMENT_MODE=escrow`, `scripts/fund-escrow.ts`). Verified LIVE with an unfunded throwaway wallet: node accepted the EIP-191 signature and refused only for "insufficient escrow ... balance=0" — so the signing format is correct. A funded paid answer is still untested.
- [x] Miner ranking from `/api/miners` (`scores[]` per intent: rank, score) — `listMiners` now returns best-ranked first
- [x] Track 2 provider built: `SSL_VERIFICATION_CERT` (24 miners, Deterministic) — `lib/ssl.ts`, `/api/miner/ssl-verification`, `miner.yaml`. Live-tested valid certs (google.com, github.com => true). Bad-cert hosts returned false but with ECONNRESET in this sandbox (could not confirm CERT_HAS_EXPIRED reason here). Needs deploy + registration.
- [ ] Track 3 evaluator for SSL: no good public no-key API returning cert validity found — likely skip
