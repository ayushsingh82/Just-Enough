import { MOCK_TRUTH, mode } from './telegraph.ts';
import type { Truth } from './types.ts';

/** USD->currency reference rate from Frankfurter (ECB). Public, no key. */
export async function fxTruth(currency: string): Promise<Truth> {
  if (mode() === 'mock') {
    return { value: MOCK_TRUTH(currency), source: 'mock', fetchedAt: new Date().toISOString() };
  }
  const r = await fetch(`https://api.frankfurter.app/latest?from=USD&to=${currency}`, {
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) throw new Error(`frankfurter HTTP ${r.status}`);
  const j = (await r.json()) as { rates?: Record<string, number> };
  const v = j.rates?.[currency];
  if (typeof v !== 'number') throw new Error('frankfurter: no rate');
  return { value: v, source: 'frankfurter.app (ECB)', fetchedAt: new Date().toISOString() };
}
