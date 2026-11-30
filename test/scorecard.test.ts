import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judge, minerScores, reassess } from '../lib/scorecard.ts';
import type { PolicyRun, Purchase } from '../lib/types.ts';

const buy = (id: string, value: number | undefined, ms = 100, cost = 0.01): Purchase =>
  ({ minerId: id, minerName: id, ok: value !== undefined, value, costUsd: cost, durationMs: ms });
const run = (truth: number, ...purchases: Purchase[]): PolicyRun =>
  ({ policy: 'fixed3', questionId: 'q', purchases, truth, totalCostUsd: purchases.reduce((s, p) => s + p.costUsd, 0) });

// good: always right, pricey. cheap: always right, cheaper. bad: inverse rate. flaky: half fail.
const runs = Array.from({ length: 6 }, (_, i) => run(1, buy('good', 1, 200, 0.02), buy('cheap', 1.001, 50, 0.01), buy('bad', 1.1, 80), buy('flaky', i % 2 ? 1 : undefined, 900)));

test('scores accuracy, reliability, latency and cost per correct', () => {
  const s = Object.fromEntries(minerScores(runs).map((m) => [m.minerId, m]));
  assert.equal(s.good.accuracy, 1);
  assert.equal(s.bad.accuracy, 0);
  assert.equal(s.flaky.reliability, 0.5);
  assert.equal(s.cheap.medianMs, 50);
  assert.ok(Math.abs(s.good.costPerCorrectUsd! - 0.02) < 1e-9);
  assert.equal(s.bad.costPerCorrectUsd, null);
});

test('judge flags the cheaper equal provider and the one to drop', () => {
  const v = Object.fromEntries(judge(minerScores(runs)).map((m) => [m.minerId, m.verdict]));
  assert.equal(v.cheap, 'best');            // same accuracy, lower cost per correct wins the tie
  assert.equal(v.good, 'ok');
  assert.equal(v.bad, 'drop');
});

test('too few graded asks are not judged', () => {
  const v = judge(minerScores([run(1, buy('new', 1))]));
  assert.equal(v[0].verdict, 'insufficient-data');
});

test('reassess reports verdict changes and new providers', () => {
  const prev = judge(minerScores(runs));
  const worse = runs.map((r) => ({ ...r, purchases: r.purchases.map((p) => (p.minerId === 'cheap' ? buy('cheap', 2) : p)) }));
  const curr = judge(minerScores([...worse, ...worse, run(1, buy('fresh', 1))]));
  const ch = reassess(prev, curr);
  assert.ok(ch.some((c) => c.minerId === 'cheap' && c.kind !== 'new'));
  assert.ok(ch.some((c) => c.minerId === 'fresh' && c.kind === 'new'));
  assert.deepEqual(reassess(null, curr), []);
});

test('a provider paid several times with no usable answer is dropped', () => {
  const rs = Array.from({ length: 3 }, () => run(1, buy('silent', undefined), buy('ok', 1)));
  const v = Object.fromEntries(judge(minerScores(rs)).map((m) => [m.minerId, m.verdict]));
  assert.equal(v.silent, 'drop');
});
