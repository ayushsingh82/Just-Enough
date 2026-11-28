"use client";
import { useState } from "react";
import { PageHeader, Panel, Table, usd } from "@/components/ui";
import { useApi } from "@/components/use-api";
import type { Miner } from "@/lib/types";

export default function Miners() {
  const [intent, setIntent] = useState("FX_NOW_EUR");
  const [draft, setDraft] = useState(intent);
  const { data, error, loading } = useApi<{ intent: string; count: number; miners: Miner[] }>(`/api/miners?intent=${encodeURIComponent(intent)}`);
  return (
    <>
      <PageHeader title="Miners" description="Ranked providers that can answer an intent. Policies buy from the top of this list." />
      <div className="stack">
        <Panel title="Intent">
          <form className="form" onSubmit={(e) => { e.preventDefault(); setIntent(draft.trim() || "FX_NOW_EUR"); }}>
            <label className="field"><span className="label">Intent id</span><input style={{ width: 240 }} value={draft} onChange={(e) => setDraft(e.target.value)} /></label>
            <button className="btn primary sm" type="submit">Load miners</button>
          </form>
        </Panel>
        {error && !loading && <div className="err">{error}</div>}
        <Panel title={data?.intent ?? intent} subtitle={data ? `${data.count} miners` : undefined}>
          {!data ? <p className="empty">{loading ? "Loading..." : "No miners."}</p> : (
            <Table head={["#", "Miner", "Id", "Price", "Score"]}>
              {data.miners.map((m, i) => (
                <tr key={m.id}><td className="mono muted">{i + 1}</td><td>{m.name}</td><td className="mono muted">{m.id}</td><td className="mono">{usd(m.costUsd, 3)}</td><td className="mono">{m.score ?? "-"}</td></tr>
              ))}
            </Table>
          )}
        </Panel>
      </div>
    </>
  );
}
