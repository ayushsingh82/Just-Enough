import { diffBps } from './agree.ts';
import { fxTruth } from './groundtruth.ts';
import { POLICIES } from './policies.ts';
import { listMiners, makeAsk } from './telegraph.ts';
import type { AskFn, Miner, PolicyName, PolicyRun, PolicySummary, Question } from './types.ts';

export class BudgetExceeded extends Error {}

export function summarize(runs: PolicyRun[]): PolicySummary[] {
  const names = [...new Set(runs.map((r) => r.policy))] as PolicyName[];
  return names.map((policy) => {
    const rs = runs.filter((r) => r.policy === policy);
    const graded = rs.filter((r) => r.correct !== undefined);
    const correct = graded.filter((r) => r.correct).length;
    const totalCostUsd = rs.reduce((s, r) => s + r.totalCostUsd, 0);
    return {
      policy,
      n: rs.length,
      answered: graded.length,
      correct,
      accuracy: rs.length ? correct / rs.length : 0,
      totalCostUsd,
      avgMinersBought: rs.length ? rs.reduce((s, r) => s + r.purchases.length, 0) / rs.length : 0,
      costPerCorrectUsd: correct ? totalCostUsd / correct : null,
    };
  });
}

export function makeQuestions(intentPrefix: string, currencies: string[], n: number): Question[] {
  return Array.from({ length: n }, (_, i) => {
    const currency = currencies[i % currencies.length];
    return {
      id: `q${i + 1}-${currency}`,
      intent: `${intentPrefix}_${currency}`,
      params: { currency },
      currency,
    };
  });
}

export type BenchOpts = {
  intentPrefix?: string;
  currencies?: string[];
  questions?: number;
  budgetUsd: number;
  tolBps?: number;
  policies?: PolicyName[];
  minersFor?: (intent: string) => Promise<Miner[]>;
  askFor?: (q: Question) => AskFn;
  truthFor?: (currency: string) => Promise<{ value: number }>;
};

export async function runBenchmark(o: BenchOpts) {
  const tolBps = o.tolBps ?? 100;
  const policies = o.policies ?? (['single', 'fixed3', 'adaptive'] as PolicyName[]);
  const questions = makeQuestions(o.intentPrefix ?? 'FX_NOW', o.currencies ?? ['EUR', 'CAD', 'SEK'], o.questions ?? 6);
  const minersFor = o.minersFor ?? listMiners;
  const truthFor = o.truthFor ?? fxTruth;
  const minerCache = new Map<string, Miner[]>();
  const runs: PolicyRun[] = [];
  let spent = 0;

  for (const q of questions) {
    if (!minerCache.has(q.intent)) minerCache.set(q.intent, await minersFor(q.intent));
    const ranked = minerCache.get(q.intent)!;
    for (const name of policies) {
      if (spent >= o.budgetUsd) throw Object.assign(new BudgetExceeded(`budget ${o.budgetUsd} reached`), { partial: { runs, summaries: summarize(runs), spentUsd: spent } });
      const ask = o.askFor ? o.askFor(q) : makeAsk(q.intent, q.params, 'rate');
      const res = await POLICIES[name](ranked, ask, { tolBps });
      spent += res.totalCostUsd;
      let truth: number | undefined;
      try { truth = (await truthFor(q.currency)).value; } catch { /* leave ungraded */ }
      const errorBps = truth !== undefined && res.finalValue !== undefined ? diffBps(res.finalValue, truth) : undefined;
      runs.push({
        ...res,
        questionId: q.id,
        truth,
        errorBps,
        correct: errorBps === undefined ? (truth !== undefined ? false : undefined) : errorBps <= tolBps,
      });
    }
  }
  return { runs, summaries: summarize(runs), spentUsd: spent, questions: questions.length, tolBps };
}
