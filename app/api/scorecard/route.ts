import { judge, minerScores, reassess } from '@/lib/scorecard';
import { loadJson } from '@/lib/store';
import type { PolicyRun, PolicySummary } from '@/lib/types';

type Results = { runs: PolicyRun[]; summaries: PolicySummary[]; spentUsd: number; questions: number; tolBps?: number; finishedAt?: string };

/** Provider economics: accuracy, reliability, latency and cost per correct answer, plus what changed since the previous run. */
export async function GET() {
  const r = await loadJson<Results>('results.json');
  if (!r?.runs?.length) return Response.json({ error: 'no results yet; POST /api/benchmark' }, { status: 404 });
  const tol = r.tolBps ?? 100;
  const miners = judge(minerScores(r.runs, tol));
  const prevRaw = await loadJson<Results>('results-prev.json');
  const prev = prevRaw?.runs?.length ? judge(minerScores(prevRaw.runs, prevRaw.tolBps ?? 100)) : null;
  const best = miners.find((m) => m.verdict === 'best');
  const cheaper = miners.filter((m) => m.verdict === 'equal-for-less');
  const wasted = miners.filter((m) => m.verdict === 'drop').reduce((s, m) => s + m.spendUsd, 0);
  return Response.json({
    tolBps: tol,
    finishedAt: r.finishedAt ?? null,
    totalSpendUsd: r.spentUsd,
    policies: r.summaries,
    miners,
    best: best?.name ?? null,
    equalForLess: cheaper.map((m) => m.name),
    spendOnDroppedUsd: wasted,
    changes: reassess(prev, miners),
  });
}
