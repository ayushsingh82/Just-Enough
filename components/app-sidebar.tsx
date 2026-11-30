"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, Gauge, ListOrdered, Pickaxe, Scale, type LucideIcon } from "lucide-react";
import { Logo } from "@/components/ui";

const SECTIONS: { label: string; items: { href: string; label: string; icon: LucideIcon }[] }[] = [
  { label: "Overview", items: [{ href: "/dashboard", label: "Benchmark", icon: Gauge }, { href: "/scorecard", label: "Economics", icon: Scale }] },
  { label: "Data", items: [{ href: "/runs", label: "Runs", icon: ListOrdered }, { href: "/miners", label: "Miners", icon: Pickaxe }] },
  { label: "System", items: [{ href: "/system", label: "Health", icon: Activity }] },
];
const active = (p: string, h: string) => p === h || p.startsWith(`${h}/`);

export function AppSidebar() {
  const p = usePathname();
  return (
    <>
      <aside className="sidebar">
        <div style={{ padding: "4px 4px 0" }}><Logo /></div>
        <nav className="nav">
          {SECTIONS.map((s) => (
            <div key={s.label} className="nav-group">
              <span className="label">{s.label}</span>
              {s.items.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={active(p, href) ? "active" : ""}><Icon />{label}</Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="side-foot"><span className="dot" />Practice spend only<p className="muted" style={{ marginTop: 4 }}>Budget-capped benchmark runs.</p></div>
      </aside>
      <div className="topbar">
        <div className="row"><Logo /></div>
        <nav className="pills">
          {SECTIONS.flatMap((s) => s.items).map(({ href, label }) => (
            <Link key={href} href={href} className={active(p, href) ? "active" : ""}>{label}</Link>
          ))}
        </nav>
      </div>
    </>
  );
}
