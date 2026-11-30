import { BrandMark } from "@/components/ui";

const REPO = "https://github.com/ayushsingh82/Just-Enough";
const COLS = [
  { title: "Product", links: [["Benchmark", "/dashboard"], ["Runs", "/runs"], ["Miners", "/miners"], ["System health", "/system"]] },
  { title: "Project", links: [["Source code", REPO], ["Demo video", "https://youtu.be/9FXMwIvaqvY"], ["README", `${REPO}#readme`], ["Mission issue #198", "https://github.com/telegraphprotocol/bounties/issues/198"]] },
  { title: "Built on", links: [["Telegraph", "https://telegraphprotocol.com"], ["Anjoman", "https://anjoman.ai"], ["Frankfurter (ECB rates)", "https://frankfurter.dev"], ["Next.js", "https://nextjs.org"]] },
];

export function LandingFooter() {
  return (
    <footer className="l-foot">
      <div className="wrap">
        <div className="lf-grid">
          <div className="lf-brand">
            <a href="/" className="logo"><BrandMark /><span>Just-Enough</span></a>
            <p>Buy only as many answers as you need. A procurement router that measures cost per verified correct answer.</p>
            <span className="lf-net"><i />Sepolia testnet</span>
          </div>
          {COLS.map((c) => (
            <nav key={c.title} className="lf-col" aria-label={c.title}>
              <h4>{c.title}</h4>
              <ul>
                {c.links.map(([label, href]) => (
                  <li key={label}>
                    <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="lf-bottom">
          <p>Built for the Telegraph Hackathon Season II, Mission 10 (Model Economy), Route 2: procurement, not selection.</p>
          <p>Results are from a small testnet sample and are not production evidence. Spend is capped per run.</p>
        </div>
      </div>
    </footer>
  );
}
