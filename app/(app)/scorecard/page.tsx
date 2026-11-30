"use client";
import { Chip, PageHeader, Panel, PulseRail, Table, pct, usd, type Tone } from "@/components/ui";
import { useApi } from "@/components/use-api";
import type { PolicySummary } from "@/lib/types";
import type { Change, ScoredMiner, Verdict } from "@/lib/scorecard";

type Data = {
  tolBps: number; finishedAt: string | null; totalSpendUsd: number; policies: PolicySummary[]; miners: ScoredMiner[];
  best: string | null; equalForLess: string[]; spendOnDroppedUsd: number; changes: Change[];
};

const TONE: Record<Verdict, Tone> = { best: "good", "equal-for-less": "good", ok: "default", drop: "bad", "insufficient-data": "warn" };
const LABEL: Record<Verdict, string> = { best: "best", "equal-for-less": "equal for less", ok: "ok", drop: "drop", "insufficient-data": "need more data" };
const ms = (n: number | null) => (n == null ? "-" : `${Math.round(n)} ms`);

export default function Scorecard() {
  const { data, error, loading } = useApi<Data>("/api/scorecard");
  return (
    <>
      <PageHeader
        title="Provider economics"
        description="Which provider earns its price on your workload: correctness, reliability, latency and cost per successfully fulfilled task, reassessed on every run."
      />
      {error && !loading && <div className="err">{error}</div>}
      {data && (
        <div className="stack">
          <PulseRail items={[
            { label: "Best provider", value: data.best ?? "-", hint: "highest checked accuracy", tone: "good" },
            { label: "Equal for less", value: String(data.equalForLess.length), hint: data.equalForLess.join(", ") || "none found" },
            { label: "Spent on dropped", value: usd(data.spendOnDroppedUsd, 2), hint: `of ${usd(data.totalSpendUsd, 2)} total`, tone: data.spendOnDroppedUsd > 0 ? "bad" : "default" },
            { label: "Tolerance", value: `${data.tolBps} bps`, hint: "answer counts as correct inside this" },
          ]} />
          <Panel title="Providers" subtitle="Graded against the public ground truth. Cost per correct = spend / correct answers.">
            <Table head={["Provider", "Asks", "Reliable", "Accuracy", "Median", "p95", "Spend", "Cost / correct", "Verdict"]}>
              {data.miners.map((m) => (
                <tr key={m.minerId}>
                  <td>{m.name}</td>
                  <td className="mono">{m.asks}</td>
                  <td className="mono">{pct(m.reliability)}</td>
                  <td className="mono">{m.graded ? `${m.correct}/${m.graded} (${pct(m.accuracy)})` : "-"}</td>
                  <td className="mono">{ms(m.medianMs)}</td>
                  <td className="mono">{ms(m.p95Ms)}</td>
                  <td className="mono">{usd(m.spendUsd, 2)}</td>
                  <td className="mono">{usd(m.costPerCorrectUsd, 3)}</td>
                  <td><Chip tone={TONE[m.verdict]}>{LABEL[m.verdict]}</Chip></td>
                </tr>
              ))}
            </Table>
          </Panel>
          <Panel title="Buying policies" subtitle="Cost per verified correct answer for each policy.">
            <Table head={["Policy", "Accuracy", "Miners bought (avg)", "Spend", "Cost / correct"]}>
              {data.policies.map((p) => (
                <tr key={p.policy}><td className="mono">{p.policy}</td><td className="mono">{p.correct}/{p.n}</td><td className="mono">{p.avgMinersBought.toFixed(1)}</td><td className="mono">{usd(p.totalCostUsd, 2)}</td><td className="mono">{usd(p.costPerCorrectUsd, 3)}</td></tr>
              ))}
            </Table>
          </Panel>
          <Panel title="Changes since the previous run" subtitle="Continuous reassessment: a provider that improves or degrades shows up here.">
            {data.changes.length === 0 ? <p className="empty">No changes yet. Run the benchmark again to compare.</p> : (
              <Table head={["Provider", "Change", "From", "To"]}>
                {data.changes.map((c) => <tr key={c.minerId + c.kind}><td>{c.name}</td><td className="mono">{c.kind}</td><td className="mono">{c.from ?? "-"}</td><td className="mono">{c.to}</td></tr>)}
              </Table>
            )}
          </Panel>
        </div>
      )}
    </>
  );
}
