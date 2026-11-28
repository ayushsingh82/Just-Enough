import Link from "next/link";
import { Coins, Scale, ShieldCheck, Layers } from "lucide-react";
import { Logo } from "@/components/ui";
import { PolicyDiagram } from "@/components/svg";

const FEATURES = [
  { icon: Coins, title: "single", body: "Buy one answer from the top-ranked miner. Cheapest, but trusts one source." },
  { icon: Layers, title: "fixed3", body: "Always buy three and take the median. Accurate, but you pay for agreement you may not need." },
  { icon: Scale, title: "adaptive", body: "Buy two. Only buy a third when they disagree beyond tolerance." },
  { icon: ShieldCheck, title: "Ground truth", body: "Every answer is graded against a public reference value fetched at question time." },
];

export default function Landing() {
  return (
    <>
      <nav className="l-nav"><div className="wrap">
        <Logo />
        <div className="l-links"><a href="#policies">Policies</a><a href="#how">How it works</a></div>
        <Link href="/dashboard" className="btn primary sm">Open app</Link>
      </div></nav>
      <section className="hero"><div className="wrap">
        <span className="pill">Telegraph Hackathon S2 / Model Economy</span>
        <h1>Buy <em>just enough</em> answers to be right.</h1>
        <p className="sub">A procurement router that benchmarks buying policies and reports the number that matters: cost per verified correct answer.</p>
        <div className="cta"><Link href="/dashboard" className="btn primary">Open benchmark</Link><Link href="/miners" className="btn">Browse miners</Link></div>
        <div style={{ margin: "56px auto 0", maxWidth: 820 }}><PolicyDiagram /></div>
      </div></section>
      <section className="section" id="policies"><div className="wrap">
        <span className="label">Policies</span>
        <h2>Three ways to buy. One honest number.</h2>
        <div className="cards">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div className="card" key={title}><Icon className="ic" /><h3 className="mono" style={{ fontSize: 16 }}>{title}</h3><p>{body}</p></div>
          ))}
        </div>
      </div></section>
      <section className="section" id="how"><div className="wrap">
        <span className="label">How it works</span>
        <h2>Same questions, same truth, capped spend.</h2>
        <p className="lead">Each run is budget-guarded and aborts before paying past the cap. Results and receipts are kept so any reviewer can reproduce them.</p>
        <div style={{ marginTop: 32 }}><Link href="/dashboard" className="btn primary">Run it</Link></div>
      </div></section>
      <footer className="l-foot"><div className="wrap"><span>Just-Enough</span><span>Practice spend only</span></div></footer>
    </>
  );
}
