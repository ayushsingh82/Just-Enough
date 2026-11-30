import { loadJson } from '@/lib/store';

type Summary = { policy: string; n: number; correct: number; accuracy: number; totalCostUsd: number; avgMinersBought: number; costPerCorrectUsd: number };
type Run = { truth?: number; purchases: { minerName: string; ok: boolean; value?: number; costUsd: number }[] };
type Results = { summaries: Summary[]; runs: Run[]; spentUsd: number; questions: number; tolBps: number };

export type Scoreboard = { name: string; asks: number; correct: number; spend: number };
export type LandingData = { summaries: Summary[]; spentUsd: number; questions: number; paidAsks: number; miners: Scoreboard[] };

/** Real benchmark numbers for the landing page (cached at build time). Null if no results exist. */
export async function getLandingData(): Promise<LandingData | null> {
  'use cache';
  const r = await loadJson<Results>('results.json');
  if (!r?.summaries?.length) return null;
  const by = new Map<string, Scoreboard>();
  let paidAsks = 0;
  for (const run of r.runs) for (const p of run.purchases) {
    if (!p.ok || p.value === undefined || run.truth === undefined) continue;
    paidAsks++;
    const name = p.minerName.split(/ — | \(| - /)[0].slice(0, 30);
    const s = by.get(name) ?? { name, asks: 0, correct: 0, spend: 0 };
    s.asks++; s.spend += p.costUsd;
    if (Math.abs(p.value - run.truth) / run.truth <= (r.tolBps ?? 100) / 10000) s.correct++;
    by.set(name, s);
  }
  return { summaries: r.summaries, spentUsd: r.spentUsd, questions: r.questions, paidAsks, miners: [...by.values()].sort((a, b) => b.asks - a.asks) };
}
