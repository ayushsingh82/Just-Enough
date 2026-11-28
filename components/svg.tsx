/* Custom SVG illustrations and charts for Just-Enough (dark theme, violet accent). */
import type { PolicySummary } from "@/lib/types";

const COIN = (cx: number, cy: number, o = 1) => (
  <g key={`${cx}-${cy}`} opacity={o}>
    <circle cx={cx} cy={cy} r="13" fill="#1e1e1e" stroke="oklch(0.68 0.17 285)" strokeWidth="2" />
    <path d={`M${cx - 4} ${cy}h8M${cx} ${cy - 4}v8`} stroke="oklch(0.68 0.17 285)" strokeWidth="2" strokeLinecap="round" />
  </g>
);

const Col = ({ x, title, sub, coins, tone }: { x: number; title: string; sub: string; coins: [number, number, number?][]; tone: string }) => (
  <g transform={`translate(${x} 0)`}>
    <rect x="0" y="0" width="240" height="250" rx="16" fill="#1a1a1a" stroke="rgb(255 255 255 / 10%)" />
    <text x="20" y="34" fontFamily="ui-monospace, Menlo, monospace" fontSize="14" fontWeight="700" fill="#f2f2f5">{title}</text>
    <text x="20" y="54" fontFamily="ui-monospace, Menlo, monospace" fontSize="11" fill="#9a9aa6">{sub}</text>
    <path d="M20 72h200" stroke="rgb(255 255 255 / 8%)" />
    {coins.map(([cx, cy, o]) => COIN(cx, cy, o ?? 1))}
    <path d="M120 170v26" stroke={tone} strokeWidth="2" strokeDasharray="3 5" />
    <path d="M112 192l8 9 8-9" fill="none" stroke={tone} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="60" y="208" width="120" height="28" rx="14" fill={tone} fillOpacity=".15" stroke={tone} strokeOpacity=".5" />
    <text x="120" y="226" textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="11" fontWeight="700" fill={tone}>ANSWER</text>
  </g>
);

/** Landing diagram: how many miners each policy buys. */
export function PolicyDiagram() {
  return (
    <svg viewBox="0 0 780 250" width="100%" role="img" aria-label="single buys one miner, fixed3 buys three, adaptive buys two and a third only on disagreement">
      <Col x={0} title="single" sub="1 miner" tone="#fbbf24" coins={[[120, 120]]} />
      <Col x={270} title="fixed3" sub="always 3 miners" tone="#f87171" coins={[[70, 120], [120, 120], [170, 120]]} />
      <Col x={540} title="adaptive" sub="2, a 3rd only if they disagree" tone="#34d399" coins={[[85, 120], [155, 120], [120, 150, 0.3]]} />
    </svg>
  );
}

/** Cost per correct answer (x) against accuracy (y), one dot per policy. */
export function ParetoChart({ data }: { data: PolicySummary[] }) {
  const W = 520, H = 260, L = 48, B = 36, T = 16, R = 24;
  const pts = data.filter((d) => d.costPerCorrectUsd != null);
  const maxX = Math.max(...pts.map((d) => d.costPerCorrectUsd!), 0.01) * 1.25;
  const x = (v: number) => L + (v / maxX) * (W - L - R);
  const y = (a: number) => T + (1 - a) * (H - T - B);
  const color: Record<string, string> = { single: "#fbbf24", fixed3: "#f87171", adaptive: "#34d399" };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Accuracy versus cost per correct answer">
      {[0, 0.5, 1].map((a) => (
        <g key={a}>
          <path d={`M${L} ${y(a)}H${W - R}`} stroke="rgb(255 255 255 / 8%)" strokeDasharray="3 6" />
          <text x={L - 8} y={y(a) + 4} textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fill="#9a9aa6">{Math.round(a * 100)}%</text>
        </g>
      ))}
      <path d={`M${L} ${H - B}H${W - R}`} stroke="rgb(255 255 255 / 20%)" />
      <text x={W - R} y={H - 8} textAnchor="end" fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fill="#9a9aa6">COST PER CORRECT ANSWER (USD)</text>
      <text x={L} y={H - 8} fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fill="#9a9aa6">$0</text>
      {pts.map((d) => (
        <g key={d.policy}>
          <circle cx={x(d.costPerCorrectUsd!)} cy={y(d.accuracy)} r="16" fill={color[d.policy] ?? "#a78bfa"} fillOpacity=".18" />
          <circle cx={x(d.costPerCorrectUsd!)} cy={y(d.accuracy)} r="7" fill={color[d.policy] ?? "#a78bfa"} />
          <text x={x(d.costPerCorrectUsd!)} y={y(d.accuracy) - 24} textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="11" fontWeight="700" fill="#f2f2f5">{d.policy}</text>
          <text x={x(d.costPerCorrectUsd!)} y={y(d.accuracy) + 30} textAnchor="middle" fontFamily="ui-monospace, Menlo, monospace" fontSize="10" fill="#9a9aa6">${d.costPerCorrectUsd!.toFixed(3)}</text>
        </g>
      ))}
    </svg>
  );
}
