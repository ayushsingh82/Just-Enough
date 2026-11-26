import type { ReactNode } from "react";

export type Tone = "default" | "good" | "bad" | "warn";
const T: Record<Tone, string> = { default: "", good: "good", bad: "bad", warn: "warn" };

export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role="img" aria-label="Just-Enough">
      <rect width="64" height="64" rx="16" fill="var(--accent)" />
      <g fill="none" stroke="var(--accent-fg)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 40 H46" />
        <path d="M18 40 A14 14 0 0 1 46 40" opacity="0.6" />
        <path d="M32 40 L40 26" />
      </g>
    </svg>
  );
}
export const Logo = ({ href = "/" }: { href?: string }) => (
  <a href={href} className="logo"><BrandMark /><span>Just-Enough</span></a>
);

export function PageHeader({ title, description }: { title: string; description: string }) {
  return <header className="page-header"><h1>{title}</h1><p>{description}</p></header>;
}
export function Panel({ title, subtitle, right, children }: { title: string; subtitle?: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="panel">
      <header><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{right}</header>
      {children}
    </section>
  );
}
export type PulseItem = { label: string; value: string; hint?: string; tone?: Tone };
export function PulseRail({ items }: { items: PulseItem[] }) {
  return (
    <div className="rail">
      {items.map((i) => (
        <div key={i.label}>
          <p className="label" style={{ letterSpacing: "0.2em" }}>{i.label}</p>
          <p className={`v ${T[i.tone ?? "default"]}`}>{i.value}</p>
          {i.hint && <p className="h">{i.hint}</p>}
        </div>
      ))}
    </div>
  );
}
export const Chip = ({ children, tone = "default" }: { children: ReactNode; tone?: Tone }) => <span className={`chip ${T[tone]}`}>{children}</span>;
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="tbl-wrap"><table className="tbl"><thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
  );
}
export const usd = (n: number | null | undefined, d = 3) => (n == null ? "-" : `$${n.toFixed(d)}`);
export const pct = (n: number) => `${(n * 100).toFixed(0)}%`;
