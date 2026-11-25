import { agree, mean, median } from './agree.ts';
import type { AskFn, Miner, PolicyName, PolicyResult, Purchase } from './types.ts';

type Opts = { tolBps: number; maxMiners?: number };

/** Pull miners from the ranked list until `wanted` valid answers or the cap is hit. */
async function buy(
  ranked: Miner[],
  used: Set<string>,
  purchases: Purchase[],
  ask: AskFn,
  wanted: number,
  cap: number,
): Promise<void> {
  let have = purchases.filter((p) => p.ok && p.value !== undefined).length;
  for (const m of ranked) {
    if (have >= wanted || purchases.length >= cap) return;
    if (used.has(m.id)) continue;
    used.add(m.id);
    const p = await ask(m);
    purchases.push(p);
    if (p.ok && p.value !== undefined) have++;
  }
}

const valid = (ps: Purchase[]) =>
  ps.filter((p) => p.ok && p.value !== undefined).map((p) => p.value as number);

const total = (ps: Purchase[]) => ps.reduce((s, p) => s + p.costUsd, 0);

function result(policy: PolicyName, purchases: Purchase[], finalValue?: number, noConsensus?: boolean): PolicyResult {
  return { policy, purchases, finalValue, noConsensus, totalCostUsd: total(purchases) };
}

export async function single(ranked: Miner[], ask: AskFn, o: Opts): Promise<PolicyResult> {
  const purchases: Purchase[] = [];
  await buy(ranked, new Set(), purchases, ask, 1, o.maxMiners ?? 4);
  const v = valid(purchases);
  return result('single', purchases, v[0]);
}

export async function fixed3(ranked: Miner[], ask: AskFn, o: Opts): Promise<PolicyResult> {
  const purchases: Purchase[] = [];
  await buy(ranked, new Set(), purchases, ask, 3, Math.max(o.maxMiners ?? 4, 3));
  const v = valid(purchases);
  return result('fixed3', purchases, v.length ? median(v) : undefined);
}

/** Buy 2; stop if they agree. Otherwise buy a 3rd (and a 4th if still <3 valid) and take the median. */
export async function adaptive(ranked: Miner[], ask: AskFn, o: Opts): Promise<PolicyResult> {
  const cap = o.maxMiners ?? 4;
  const purchases: Purchase[] = [];
  const used = new Set<string>();
  await buy(ranked, used, purchases, ask, 2, cap);
  let v = valid(purchases);
  if (v.length === 2 && agree(v[0], v[1], o.tolBps)) {
    return result('adaptive', purchases, mean(v));
  }
  await buy(ranked, used, purchases, ask, 3, cap);
  v = valid(purchases);
  if (v.length === 0) return result('adaptive', purchases, undefined, true);
  if (v.length === 1) return result('adaptive', purchases, v[0]);
  return result('adaptive', purchases, median(v));
}

export const POLICIES = { single, fixed3, adaptive } as const;
