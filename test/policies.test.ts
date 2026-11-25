import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adaptive, fixed3, single } from '../lib/policies.ts';
import { runBenchmark } from '../lib/benchmark.ts';
import type { AskFn, Miner } from '../lib/types.ts';

const miners = (n: number): Miner[] => Array.from({ length: n }, (_, i) => ({ id: `m${i}`, name: `m${i}`, costUsd: 0.01 }));
const fromValues = (vals: Array<number | null>): AskFn => async (m) => {
  const v = vals[Number(m.id.slice(1))];
  return v === null ? { minerId: m.id, ok: false, costUsd: 0, durationMs: 1, error: 'fail' } : { minerId: m.id, ok: true, value: v, costUsd: 0.01, durationMs: 1 };
};

test('single buys one', async () => {
  const r = await single(miners(5), fromValues([1, 1, 1, 1, 1]), { tolBps: 100 });
  assert.equal(r.purchases.length, 1);
  assert.equal(r.finalValue, 1);
});
test('single skips failed miner', async () => {
  const r = await single(miners(5), fromValues([null, 2, 2, 2, 2]), { tolBps: 100 });
  assert.equal(r.purchases.length, 2);
  assert.equal(r.finalValue, 2);
});
test('adaptive stops at 2 when they agree', async () => {
  const r = await adaptive(miners(5), fromValues([1, 1.001, 9, 9, 9]), { tolBps: 100 });
  assert.equal(r.purchases.length, 2);
});
test('adaptive escalates to 3 on disagreement and takes median', async () => {
  const r = await adaptive(miners(5), fromValues([1, 2, 1.002, 9, 9]), { tolBps: 100 });
  assert.equal(r.purchases.length, 3);
  assert.ok(Math.abs((r.finalValue ?? 0) - 1.002) < 1e-9);
});
test('fixed3 always buys 3', async () => {
  const r = await fixed3(miners(5), fromValues([1, 1, 1, 1, 1]), { tolBps: 100 });
  assert.equal(r.purchases.length, 3);
});
test('adaptive no consensus when all fail', async () => {
  const r = await adaptive(miners(4), fromValues([null, null, null, null]), { tolBps: 100 });
  assert.equal(r.noConsensus, true);
  assert.equal(r.finalValue, undefined);
});
test('benchmark runs end-to-end on mocks and adaptive is cheaper than fixed3', async () => {
  process.env.PAYMENT_MODE = 'mock';
  const out = await runBenchmark({ questions: 6, budgetUsd: 10, minersFor: async () => miners(8), tolBps: 100 });
  const by = Object.fromEntries(out.summaries.map((s) => [s.policy, s]));
  assert.ok(by.adaptive.totalCostUsd <= by.fixed3.totalCostUsd);
  assert.equal(out.summaries.length, 3);
});
