import { escrowPost } from './escrow.ts';
import type { AskFn, Miner, Purchase } from './types.ts';

const NODE = process.env.TELEGRAPH_NODE ?? 'https://devnode.telegraphprotocol.com';
const BACKEND = process.env.TELEGRAPH_BACKEND ?? 'https://backend.telegraphprotocol.com';

export type Mode = 'mock' | 'apikey' | 'escrow';
// An API key means real paid calls; with no key it stays in mock mode (fake answers, no spend).
export const mode = (): Mode => ((process.env.PAYMENT_MODE as Mode) || (process.env.ANJOMAN_API_KEY ? 'apikey' : 'mock'));

/** Free: rank per miner for an intent, from /api/miners (scores[] has {intent_id, rank, score}). */
export async function fetchRanks(intent: string): Promise<Map<string, { rank: number; score: number }>> {
  const out = new Map<string, { rank: number; score: number }>();
  try {
    const r = await fetch(`${NODE}/api/miners?intent=${intent}&limit=200`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return out;
    const arr = (await r.json()) as Array<{ id: string | number; scores?: Array<{ intent_id: string; rank: number; score: number }> }>;
    for (const m of Array.isArray(arr) ? arr : []) {
      const sc = (m.scores ?? []).find((x) => x.intent_id === intent);
      if (sc) out.set(String(m.id), { rank: sc.rank, score: sc.score });
    }
  } catch { /* ranking is best-effort */ }
  return out;
}

/** Free: miners serving a (child) intent, best-ranked first (unranked last). */
export async function listMiners(intent: string): Promise<Miner[]> {
  const r = await fetch(`${NODE}/engine/v1/intents/${intent}/miners`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`listMiners ${intent}: HTTP ${r.status}`);
  const j = (await r.json()) as { miners?: Array<Record<string, unknown>> };
  const ranks = await fetchRanks(intent);
  return (j.miners ?? [])
    .filter((m) => m.compatible !== false && !/no declared field/i.test(String(m.compatibility_reason ?? '')))
    .map((m) => ({
      id: String(m.id),
      name: String(m.name ?? m.slug ?? m.id),
      costUsd: Number(m.cost_per_call ?? 0) || 0,
      rank: ranks.get(String(m.id))?.rank,
      score: ranks.get(String(m.id))?.score,
    }))
    .sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
}

/** Pull a numeric field out of the various reply shapes. */
export function extractNumber(result: unknown, field: string): number | undefined {
  const seen = new Set<unknown>();
  const walk = (o: unknown): number | undefined => {
    if (!o || typeof o !== 'object' || seen.has(o)) return undefined;
    seen.add(o);
    const rec = o as Record<string, unknown>;
    if (field in rec) {
      const n = Number(rec[field]);
      if (Number.isFinite(n)) return n;
    }
    for (const v of Object.values(rec)) {
      const n = walk(v);
      if (n !== undefined) return n;
    }
    return undefined;
  };
  return walk(result);
}

/**
 * Paid direct ask to one miner, via Anjoman API key (no wallet):
 * POST {BACKEND}/engine/ask/{minerId}  Authorization: Bearer <key>  {intent, params}
 * Reply: { result, receipt }. Rate limit: 30 req/min/key.
 */
export function makeAsk(intent: string, params: Record<string, unknown>, field: string): AskFn {
  return async (miner: Miner): Promise<Purchase> => {
    const t0 = Date.now();
    const base = { minerId: miner.id, minerName: miner.name };
    try {
      if (mode() === 'mock') return mockAsk(miner, intent, params, t0);
      if (mode() === 'escrow') {
        const pk = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
        if (!pk) throw new Error('AGENT_PRIVATE_KEY not set');
        const e = await escrowPost(`/engine/v1/ask/${miner.id}`, { intent, params }, pk, Number(process.env.ASK_TIMEOUT_MS ?? 25000));
        if (!e.paid) throw new Error(`HTTP ${e.status}: ${String(e.refusal ?? JSON.stringify(e.body)).slice(0, 200)}`);
        return {
          ...base, ok: true, value: extractNumber(e.body?.result ?? e.body, field),
          costUsd: Number(e.receipt?.amount_uusdc ?? 0) / 1e6 || Number(e.body?.cost_usd ?? 0) || miner.costUsd,
          receiptHash: e.receipt?.receipt_hash, durationMs: Date.now() - t0,
        };
      }
      const key = process.env.ANJOMAN_API_KEY;
      if (!key) throw new Error('ANJOMAN_API_KEY not set');
      const r = await fetch(`${BACKEND}/engine/ask/${miner.id}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: JSON.stringify({ intent, params }),
        signal: AbortSignal.timeout(Number(process.env.ASK_TIMEOUT_MS ?? 20000)),
      });
      const body = (await r.json().catch(() => ({}))) as Record<string, any>;
      if (!r.ok) throw new Error(`HTTP ${r.status}: ${JSON.stringify(body).slice(0, 200)}`);
      const rc = body.receipt ?? {};
      const cost = Number(rc.amount_uusdc ?? 0) / 1e6 || miner.costUsd;
      return {
        ...base,
        ok: true,
        value: extractNumber(body.result, field),
        costUsd: cost,
        receiptHash: rc.receipt_hash,
        durationMs: Date.now() - t0,
      };
    } catch (e) {
      return { ...base, ok: false, costUsd: 0, durationMs: Date.now() - t0, error: String((e as Error).message) };
    }
  };
}

// ---- mock: deterministic fake miners so the whole pipeline runs without funds ----
function hash(s: string): number {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 2 ** 32;
}
export const MOCK_TRUTH = (currency: string) => ({ EUR: 0.86, CAD: 1.4, SEK: 9.4 }[currency] ?? 1);

function mockAsk(miner: Miner, intent: string, params: Record<string, unknown>, t0: number): Purchase {
  const cur = String(params.currency ?? 'EUR');
  const truth = MOCK_TRUTH(cur);
  const u = hash(miner.id);
  // 25% of miners are wrong by ~8%; 10% fail; others within ~0.3%
  const bad = u < 0.25;
  const fail = u > 0.9;
  const noise = (hash(miner.id + cur) - 0.5) * 0.006;
  return {
    minerId: miner.id,
    minerName: miner.name,
    ok: !fail,
    error: fail ? 'mock timeout' : undefined,
    value: fail ? undefined : truth * (1 + (bad ? 0.08 : noise)),
    costUsd: miner.costUsd || 0.01,
    receiptHash: fail ? undefined : `mock-${miner.id}-${cur}`,
    durationMs: Date.now() - t0 + 5,
  };
}
