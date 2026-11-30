// Just-Enough MCP server (stdio). Lets an agent read provider economics and, only with explicit consent, run a capped paid benchmark.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { BudgetExceeded, runBenchmark } from '../lib/benchmark.ts';
import { judge, minerScores, reassess } from '../lib/scorecard.ts';
import { loadJson, saveJson } from '../lib/store.ts';
import { listMiners, mode } from '../lib/telegraph.ts';
import type { PolicyRun, PolicySummary } from '../lib/types.ts';

type Results = { runs: PolicyRun[]; summaries: PolicySummary[]; spentUsd: number; tolBps?: number; partial?: boolean };
const text = (o: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(o, null, 2) }] });
const fail = (m: string) => ({ isError: true, content: [{ type: 'text' as const, text: m }] });

const server = new McpServer({ name: 'just-enough', version: '0.1.0' });

server.registerTool('provider_scorecard', {
  description: 'Free. Per-provider accuracy, answer rate, latency, spend and cost per correct answer from the latest benchmark, with a verdict (best, equal-for-less, drop, ok, insufficient-data) and what changed since the previous run.',
  inputSchema: {},
}, async () => {
  const r = await loadJson<Results>('results.json');
  if (!r?.runs?.length) return fail('No results yet. Run the run_benchmark tool first.');
  const tol = r.tolBps ?? 100;
  const miners = judge(minerScores(r.runs, tol));
  const prev = await loadJson<Results>('results-prev.json');
  return text({ tolBps: tol, totalSpendUsd: r.spentUsd, policies: r.summaries, miners, changes: reassess(prev?.runs?.length ? judge(minerScores(prev.runs, prev.tolBps ?? 100)) : null, miners) });
});

server.registerTool('list_miners', {
  description: 'Free. Ranked Telegraph miners for an intent, best first. Example intent: FX_NOW_EUR.',
  inputSchema: { intent: z.string().regex(/^[A-Z0-9_]{3,80}$/).default('FX_NOW_EUR') },
}, async ({ intent }) => {
  try { return text(await listMiners(intent)); } catch (e) { return fail((e as Error).message); }
});

server.registerTool('run_benchmark', {
  description: 'PAID. Runs single, fixed3 and adaptive buying policies on FX questions (EUR, CAD, SEK) graded against ECB rates. Spends real testnet money through the configured payment mode, so it refuses unless confirm_spend is true. The budget is capped by BUDGET_USD (default 0.5).',
  inputSchema: {
    questions: z.number().int().min(1).max(6).default(3),
    budget_usd: z.number().positive().max(1).default(0.25),
    confirm_spend: z.boolean().describe('Must be true. Set it only if the user agreed to spend up to budget_usd.'),
  },
}, async ({ questions, budget_usd, confirm_spend }) => {
  if (!confirm_spend) return fail('Refused: set confirm_spend=true only after the user agrees to spend up to budget_usd.');
  const cap = Number(process.env.BUDGET_USD ?? 0.5);
  const budgetUsd = Math.min(budget_usd, cap);
  try {
    const out = await runBenchmark({ questions, budgetUsd });
    const prev = await loadJson<Results>('results.json');
    if (prev?.runs?.length && !prev.partial) await saveJson('results-prev.json', prev);
    await saveJson('results.json', { ...out, finishedAt: new Date().toISOString(), mode: mode() });
    return text({ mode: mode(), spentUsd: out.spentUsd, summaries: out.summaries });
  } catch (e) {
    if (e instanceof BudgetExceeded) return fail(`Stopped at the budget cap (${budgetUsd} USD).`);
    return fail((e as Error).message);
  }
});

await server.connect(new StdioServerTransport());
