import Link from "next/link";
import { ArrowRight, Coins, Scale, ShieldCheck, Layers } from "lucide-react";
import { Logo } from "@/components/ui";
import { PolicyDiagram } from "@/components/svg";
import { LandingFooter } from "@/components/landing-footer";
import { getLandingData } from "@/lib/landing-data";

const FEATURES = [
  { icon: Coins, title: "single", body: "Buy one answer from the top-ranked miner. Cheapest, but trusts one source." },
  { icon: Layers, title: "fixed3", body: "Always buy three and take the median. Accurate, but you pay for agreement you may not need." },
  { icon: Scale, title: "adaptive", body: "Buy two. Only buy a third when they disagree beyond tolerance." },
  { icon: ShieldCheck, title: "Ground truth", body: "Every answer is graded against a public reference value fetched at question time." },
];

const STEPS = [
  { n: "01", title: "Ask", body: "Each policy buys answers from ranked Telegraph miners and pays per call. Every purchase keeps its receipt." },
  { n: "02", title: "Grade", body: "Every final answer is compared with a public reference value fetched at question time." },
  { n: "03", title: "Report", body: "Accuracy, spend and miners bought become one number: cost per verified correct answer." },
];
const money = (n: number) => `$${n.toFixed(n < 0.1 ? 3 : 2)}`;

export default async function Landing() {
  const d = await getLandingData();
  const single = d?.summaries.find((s) => s.policy === "single");
  const fixed = d?.summaries.find((s) => s.policy === "fixed3");
  const worst = d?.miners.find((m) => m.correct === 0);
  const maxCost = d ? Math.max(...d.summaries.map((s) => s.costPerCorrectUsd)) : 1;
  return (
    <>
      <nav className="l-nav"><div className="wrap">
        <Logo />
        <div className="l-links"><a href="#results">Results</a><a href="#policies">Policies</a><a href="#how">How it works</a><a href="#usecases">Use cases</a></div>
        <div className="l-actions"><a className="l-gh" href="https://github.com/ayushsingh82/Just-Enough" target="_blank" rel="noreferrer">GitHub</a><Link href="/dashboard" className="btn primary sm">Open app</Link></div>
      </div></nav>
      <section className="hero"><div className="wrap">
        <span className="pill">Telegraph Hackathon S2 / Model Economy</span>
        <h1>Buy <em>just enough</em> answers to be right.</h1>
        <p className="sub">A procurement router that benchmarks buying policies and reports the number that matters: cost per verified correct answer.</p>
        <div className="cta"><Link href="/dashboard" className="btn primary">Open benchmark <ArrowRight size={16} /></Link><Link href="/miners" className="btn">Browse miners</Link></div>
        {d && (
          <div className="stat-strip">
            <div><b>{d.questions}</b><span>questions graded</span></div>
            <div><b>{d.paidAsks}</b><span>paid miner answers</span></div>
            <div><b>{money(d.spentUsd)}</b><span>spent on testnet</span></div>
            <div><b>3</b><span>buying policies</span></div>
          </div>
        )}
        <div style={{ margin: "56px auto 0", maxWidth: 820 }}><PolicyDiagram /></div>
      </div></section>
      {d && single && fixed && (
        <section className="section" id="results"><div className="wrap">
          <span className="label">Real results</span>
          <h2>One miner was as accurate as three, at a third of the cost.</h2>
          <p className="lead">First paid benchmark on Sepolia: {d.questions} FX questions, every answer graded against the ECB rate.</p>
          <div className="res-grid">
            <div className="panel">
              <header><div><h2>Cost per correct answer</h2><p>Lower is better. Accuracy was 100% for all three.</p></div></header>
              {d.summaries.map((s) => (
                <div className="bar-row" key={s.policy}>
                  <span className="mono">{s.policy}</span>
                  <div className="bar"><i style={{ width: `${(s.costPerCorrectUsd / maxCost) * 100}%` }} /></div>
                  <span className="mono">{money(s.costPerCorrectUsd)}</span>
                </div>
              ))}
              <p className="res-note">{single.correct} of {single.n} correct with a single miner, {money(single.costPerCorrectUsd)} each, versus {money(fixed.costPerCorrectUsd)} for buying three.</p>
            </div>
            <div className="panel">
              <header><div><h2>Miner scoreboard</h2><p>Answers within 1% of the truth.</p></div></header>
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>Miner</th><th>Asks</th><th>Correct</th><th>Spend</th></tr></thead>
                <tbody>{d.miners.map((m) => (
                  <tr key={m.name}><td>{m.name}</td><td className="mono">{m.asks}</td><td><span className={`chip ${m.correct === m.asks ? "good" : m.correct === 0 ? "bad" : "warn"}`}>{m.correct}/{m.asks}</span></td><td className="mono">{money(m.spend)}</td></tr>
                ))}</tbody>
              </table></div>
              {worst && <p className="res-note">{worst.name} returned the inverse rate every time and took {Math.round((worst.spend / d.spentUsd) * 100)}% of the spend. That is why adaptive did not help.</p>}
            </div>
          </div>
          <p className="res-limit">Small sample: 3 currencies, {d.questions} questions, one day, testnet. Evidence for the method, not a general law.</p>
        </div></section>
      )}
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
        <div className="steps3">
          {STEPS.map((x) => (<div className="step3" key={x.n}><span className="mono">{x.n}</span><h3>{x.title}</h3><p>{x.body}</p></div>))}
        </div>
      </div></section>
      <section className="section" id="usecases"><div className="wrap">
        <span className="label">Use cases</span>
        <h2>Continuous provider economics for teams running many AI providers.</h2>
        <p className="lead">Season II commercial use case #22 (NVIDIA): measure competing providers on real workloads, then buy from the one that earns its price.</p>
        <div className="cards">
          <div className="card"><Scale className="ic" /><h3>Correctness and cost</h3><p>Every provider is graded against a public truth and scored on cost per successfully fulfilled task.</p></div>
          <div className="card"><Coins className="ic" /><h3>Equal for less</h3><p>Finds the cheaper provider that matches the best one, so a smaller specialist can replace an expensive default.</p></div>
          <div className="card"><Layers className="ic" /><h3>Reliability and latency</h3><p>Answer rate, median and p95 latency sit next to accuracy, so slow or flaky providers show up before they cost you.</p></div>
          <div className="card"><ShieldCheck className="ic" /><h3>Reassessed every run</h3><p>Each run is compared with the previous one. A provider that degrades or improves is flagged.</p></div>
        </div>
        <div className="cta" style={{ marginTop: 24 }}><Link href="/scorecard" className="btn primary">Open provider economics <ArrowRight size={16} /></Link></div>
        <p className="res-limit">Works on any intent with a checkable truth. Measured so far on FX rates only. No NVIDIA-specific integration yet.</p>
      </div></section>
      <section className="cta-band"><div className="wrap">
        <h2>See which policy earns its price.</h2>
        <p>Run a benchmark with your own budget, or browse the ranked miners.</p>
        <div className="cta"><Link href="/dashboard" className="btn primary">Open benchmark <ArrowRight size={16} /></Link><a className="btn" href="https://youtu.be/9FXMwIvaqvY" target="_blank" rel="noreferrer">Watch the demo</a></div>
      </div></section>
      <LandingFooter />
    </>
  );
}
