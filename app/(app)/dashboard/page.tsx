"use client";
import { useState } from "react";
import { PageHeader, Panel, PulseRail, Chip, Table, usd, pct } from "@/components/ui";
import { useApi } from "@/components/use-api";
import { ParetoChart } from "@/components/svg";
import type { PolicyRun, PolicySummary } from "@/lib/types";

type Results = { runs: PolicyRun[]; summaries: PolicySummary[]; spentUsd: number; questions: number; tolBps: number; finishedAt?: string; mode?: string };

export default function Dashboard() {
  const { data, error, reload, loading } = useApi<Results>("/api/results");
  const [questions, setQuestions] = useState(6);
  const [budget, setBudget] = useState(1);
  const [busy, setBusy] = useState(false);
  const [runErr, setRunErr] = useState<string | null>(null);

  async function run() {
    setBusy(true); setRunErr(null);
    const r = await fetch("/api/benchmark", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ questions, budgetUsd: budget }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) setRunErr(j.error ?? `HTTP ${r.status}`);
    setBusy(false); void reload();
  }

  const s = data?.summaries ?? [];
  const best = s.filter((x) => x.costPerCorrectUsd != null).sort((a, b) => a.costPerCorrectUsd! - b.costPerCorrectUsd!)[0];

  return (
    <>
      <PageHeader title="Benchmark" description="Three buying policies, same questions, same ground truth. The winner is the one with the lowest cost per verified correct answer." />
      <PulseRail items={[
        { label: "Policies", value: String(s.length || "-"), hint: "single, fixed3, adaptive" },
        { label: "Questions", value: String(data?.questions ?? "-") },
        { label: "Best policy", value: best?.policy ?? "-", tone: "good", hint: best ? `${usd(best.costPerCorrectUsd)} / correct` : undefined },
        { label: "Spent", value: usd(data?.spentUsd, 2) },
        { label: "Tolerance", value: data ? `${data.tolBps} bps` : "-" },
        { label: "Mode", value: data?.mode ?? "-", tone: data?.mode === "mock" ? "warn" : "default", hint: data?.finishedAt?.slice(0, 16).replace("T", " ") },
      ]} />
      {(error && !loading) && <div className="err">{error}. Run a benchmark below to create results.</div>}
      {runErr && <div className="err">{runErr}</div>}
      <div className="stack">
        <Panel title="Run a benchmark" subtitle="Budget-guarded; aborts before paying past the cap.">
          <div className="form">
            <label className="field"><span className="label">Questions</span><input type="number" min={1} max={60} value={questions} onChange={(e) => setQuestions(+e.target.value)} /></label>
            <label className="field"><span className="label">Budget USD</span><input type="number" step="0.1" min={0.01} value={budget} onChange={(e) => setBudget(+e.target.value)} /></label>
            <button className="btn primary" disabled={busy} onClick={run}>{busy ? "Running..." : "Run benchmark"}</button>
          </div>
        </Panel>
        <div className="grid2">
          <Panel title="Cost vs accuracy" subtitle="Top-left is best: accurate and cheap">
            {s.length === 0 ? <p className="empty">No results yet.</p> : <ParetoChart data={s} />}
          </Panel>
          <Panel title="Policy summary">
            {s.length === 0 ? <p className="empty">No results yet.</p> : (
              <Table head={["Policy", "Accuracy", "Miners", "Spend"]}>
                {s.map((x) => (
                  <tr key={x.policy}>
                    <td className="mono">{x.policy}{best?.policy === x.policy && <> <Chip tone="good">best</Chip></>}</td>
                    <td><Chip tone={x.accuracy >= 0.95 ? "good" : x.accuracy >= 0.8 ? "warn" : "bad"}>{pct(x.accuracy)}</Chip> <span className="muted mono">{x.correct}/{x.n}</span></td>
                    <td className="mono">{x.avgMinersBought.toFixed(1)}</td>
                    <td className="mono">{usd(x.totalCostUsd, 2)}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
