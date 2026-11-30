import type { PolicyRun } from './types.ts';

/** Per-provider scorecard: correctness, reliability, latency and cost per fulfilled task. */
export type MinerScore = {
  minerId: string;
  name: string;
  asks: number;            // paid asks attempted
  answered: number;        // asks that returned a usable value
  reliability: number;     // answered / asks
  graded: number;          // answered asks that could be graded against ground truth
  correct: number;
  accuracy: number;        // correct / graded
  medianMs: number | null;
  p95Ms: number | null;
  spendUsd: number;
  costPerCorrectUsd: number | null;   // spend / correct (cost per successfully fulfilled task)
  avgErrorBps: number | null;
};

export type Verdict = 'best' | 'equal-for-less' | 'ok' | 'drop' | 'insufficient-data';

export type ScoredMiner = MinerScore & { verdict: Verdict };

const quantile = (xs: number[], q: number): number | null => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

export function minerScores(runs: PolicyRun[], tolBps = 100): MinerScore[] {
  const by = new Map<string, { name: string; asks: number; ok: number; errs: number[]; ms: number[]; spend: number; correct: number }>();
  for (const run of runs) {
    for (const p of run.purchases) {
      const m = by.get(p.minerId) ?? { name: p.minerName ?? p.minerId, asks: 0, ok: 0, errs: [], ms: [], spend: 0, correct: 0 };
      m.asks++;
      m.spend += p.costUsd;
      if (Number.isFinite(p.durationMs)) m.ms.push(p.durationMs);
      if (p.ok && p.value !== undefined) {
        m.ok++;
        if (run.truth !== undefined && run.truth !== 0) {
          const bps = (Math.abs(p.value - run.truth) / Math.abs(run.truth)) * 10000;
          m.errs.push(bps);
          if (bps <= tolBps) m.correct++;
        }
      }
      by.set(p.minerId, m);
    }
  }
  return [...by.entries()].map(([minerId, m]) => ({
    minerId,
    name: m.name,
    asks: m.asks,
    answered: m.ok,
    reliability: m.asks ? m.ok / m.asks : 0,
    graded: m.errs.length,
    correct: m.correct,
    accuracy: m.errs.length ? m.correct / m.errs.length : 0,
    medianMs: quantile(m.ms, 0.5),
    p95Ms: quantile(m.ms, 0.95),
    spendUsd: m.spend,
    costPerCorrectUsd: m.correct ? m.spend / m.correct : null,
    avgErrorBps: m.errs.length ? m.errs.reduce((a, b) => a + b, 0) / m.errs.length : null,
  }));
}

/**
 * Label each provider. "best" = most accurate (ties go to the cheaper cost per correct answer).
 * "equal-for-less" = within `slack` of the best accuracy at a lower cost per correct answer.
 * "drop" = enough samples and accuracy below `dropBelow`, or `minGraded` paid asks with no usable answer at all. Fewer than `minGraded` graded asks is not judged.
 */
export function judge(scores: MinerScore[], o: { minGraded?: number; slack?: number; dropBelow?: number } = {}): ScoredMiner[] {
  const minGraded = o.minGraded ?? 3;
  const slack = o.slack ?? 0.02;
  const dropBelow = o.dropBelow ?? 0.5;
  const eligible = scores.filter((s) => s.graded >= minGraded);
  const cpc = (s: MinerScore) => s.costPerCorrectUsd ?? Infinity;
  const best = [...eligible].sort((a, b) => b.accuracy - a.accuracy || cpc(a) - cpc(b))[0];
  return scores
    .map((s): ScoredMiner => {
      let verdict: Verdict;
      if (s.asks >= minGraded && s.answered === 0) verdict = 'drop';   // paid several times, never got a usable answer
      else if (s.graded < minGraded) verdict = 'insufficient-data';
      else if (s.accuracy < dropBelow) verdict = 'drop';
      else if (best && s.minerId === best.minerId) verdict = 'best';
      else if (best && s.accuracy >= best.accuracy - slack && cpc(s) < cpc(best)) verdict = 'equal-for-less';
      else verdict = 'ok';
      return { ...s, verdict };
    })
    .sort((a, b) => b.accuracy - a.accuracy || cpc(a) - cpc(b));
}

export type Change = { minerId: string; name: string; kind: 'new' | 'verdict' | 'accuracy'; from?: string; to: string };

/** Continuous reassessment: what changed between the previous run and this one. */
export function reassess(prev: ScoredMiner[] | null, curr: ScoredMiner[], accDelta = 0.1): Change[] {
  if (!prev) return [];
  const p = new Map(prev.map((m) => [m.minerId, m]));
  const out: Change[] = [];
  for (const c of curr) {
    const o = p.get(c.minerId);
    if (!o) { out.push({ minerId: c.minerId, name: c.name, kind: 'new', to: c.verdict }); continue; }
    if (o.verdict !== c.verdict) out.push({ minerId: c.minerId, name: c.name, kind: 'verdict', from: o.verdict, to: c.verdict });
    else if (Math.abs(o.accuracy - c.accuracy) >= accDelta) {
      out.push({ minerId: c.minerId, name: c.name, kind: 'accuracy', from: `${(o.accuracy * 100).toFixed(0)}%`, to: `${(c.accuracy * 100).toFixed(0)}%` });
    }
  }
  return out;
}
