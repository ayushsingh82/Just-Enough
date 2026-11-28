"use client";
import { PageHeader, Panel, PulseRail, Chip } from "@/components/ui";
import { useApi } from "@/components/use-api";

export default function System() {
  const { data, error, loading } = useApi<{ ok: boolean; mode: string; hasApiKey: boolean; node: string }>("/api/health");
  return (
    <>
      <PageHeader title="Health" description="Configuration sanity check. No secrets are shown." />
      {error && !loading && <div className="err">{error}</div>}
      <PulseRail items={[
        { label: "Status", value: data?.ok ? "OK" : "-", tone: data?.ok ? "good" : "default" },
        { label: "Payment mode", value: data?.mode ?? "-", tone: data?.mode === "mock" ? "warn" : "default" },
        { label: "API key", value: data ? (data.hasApiKey ? "set" : "missing") : "-", tone: data?.hasApiKey ? "good" : "warn" },
      ]} />
      <Panel title="Telegraph node" right={<Chip>{data?.mode ?? "..."}</Chip>}><p className="mono" style={{ fontSize: 13 }}>{data?.node ?? "-"}</p></Panel>
    </>
  );
}
