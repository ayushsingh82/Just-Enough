import { BudgetExceeded, runBenchmark } from '@/lib/benchmark';
import { saveJson } from '@/lib/store';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { questions?: number; budgetUsd?: number; tolBps?: number; currencies?: string[] };
  const budgetUsd = Math.min(Number(b.budgetUsd ?? process.env.BUDGET_USD ?? 1), Number(process.env.BUDGET_USD ?? 2));
  try {
    const out = await runBenchmark({ questions: Math.min(b.questions ?? 6, 60), budgetUsd, tolBps: b.tolBps, currencies: b.currencies });
    await saveJson('results.json', { ...out, finishedAt: new Date().toISOString(), mode: process.env.PAYMENT_MODE ?? 'mock' });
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
