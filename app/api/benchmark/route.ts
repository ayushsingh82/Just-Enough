import { BudgetExceeded, runBenchmark } from '@/lib/benchmark';
import { loadJson, saveJson } from '@/lib/store';
import { mode } from '@/lib/telegraph';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { questions?: number; budgetUsd?: number; tolBps?: number; currencies?: string[] };
  const cap = Number(process.env.BUDGET_USD ?? 1);   // hard cap per run, set in code (1 dollar)
  const budgetUsd = Math.min(Number(b.budgetUsd ?? cap), cap);
  try {
    const out = await runBenchmark({ questions: Math.min(b.questions ?? 6, 60), budgetUsd, tolBps: b.tolBps, currencies: b.currencies });
    const prev = await loadJson<{ runs?: unknown[]; partial?: boolean }>('results.json');
    if (prev?.runs?.length && !prev.partial) await saveJson('results-prev.json', prev);
    await saveJson('results.json', { ...out, finishedAt: new Date().toISOString(), mode: mode() });
    return Response.json(out);
  } catch (e) {
    if (e instanceof BudgetExceeded) {
      const partial = (e as unknown as { partial: unknown }).partial;
      await saveJson('results.json', { partial: true, ...(partial as object) });
      return Response.json({ error: e.message, partial }, { status: 402 });
    }
    return Response.json({ error: String((e as Error).message) }, { status: 500 });
  }
}
