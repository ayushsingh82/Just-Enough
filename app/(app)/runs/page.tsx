"use client";
import { PageHeader, Panel, Chip, Table, usd } from "@/components/ui";
import { useApi } from "@/components/use-api";
import type { PolicyRun } from "@/lib/types";

export default function Runs() {
  const { data, error, loading } = useApi<{ runs: PolicyRun[] }>("/api/results");
  const runs = data?.runs ?? [];
  return (
    <>
      <PageHeader title="Runs" description="Every policy run against every question, with the miners bought, the final value and its error versus ground truth." />
      {error && !loading && <div className="err">{error}</div>}
      <Panel title="All runs" subtitle={`${runs.length} policy runs`}>
        {runs.length === 0 ? <p className="empty">Nothing here yet.</p> : (
          <Table head={["Question", "Policy", "Miners", "Value", "Truth", "Error", "Cost", "Result"]}>
            {runs.map((r, i) => (
              <tr key={i}>
                <td className="mono">{r.questionId}</td>
                <td className="mono">{r.policy}</td>
                <td className="mono">{r.purchases.length}</td>
                <td className="mono">{r.finalValue?.toFixed(4) ?? "-"}</td>
                <td className="mono">{r.truth?.toFixed(4) ?? "-"}</td>
                <td className="mono">{r.errorBps != null ? `${r.errorBps.toFixed(1)} bps` : "-"}</td>
                <td className="mono">{usd(r.totalCostUsd, 2)}</td>
                <td>{r.noConsensus ? <Chip tone="warn">no consensus</Chip> : r.correct === undefined ? <Chip>ungraded</Chip> : <Chip tone={r.correct ? "good" : "bad"}>{r.correct ? "correct" : "wrong"}</Chip>}</td>
              </tr>
            ))}
          </Table>
        )}
      </Panel>
    </>
  );
}
