import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  FileSearch,
  GitBranch,
  ShieldCheck,
} from "lucide-react";
import { Header } from "@/components/header";
const examples = [
  {
    title: "Robot imitation learning",
    query:
      "Can counterfactual demonstrations improve robot imitation learning?",
  },
  {
    title: "Language model evaluation",
    query: "How can language model factual accuracy be evaluated?",
  },
  {
    title: "Efficient AI inference",
    query: "Methods for efficient machine learning model inference",
  },
];
export default function Home() {
  return (
    <>
      <Header />
      <main>
        <section className="hero container">
          <div>
            <p className="eyebrow">LITERATURE RESEARCH WORKSPACE</p>
            <h1>
              Follow the evidence.
              <br />
              <em>Shape your idea.</em>
            </h1>
            <p className="hero-description">
              Find papers, trace their citations, and test your research
              question against published work.
            </p>
            <div className="hero-actions">
              <Link href="/research/new" className="primary-button">
                Explore the literature <ArrowRight size={17} />
              </Link>
              <Link href="/research/challenge" className="secondary-button">
                Challenge My Idea <ArrowUpRight size={16} />
              </Link>
            </div>
            <div className="hero-note">
              <span className="status-dot" /> Powered by OpenAlex academic
              metadata
            </div>
          </div>
          <Link
            href="/research/map"
            className="hero-map"
            aria-label="Explore the paper map"
          >
            <svg aria-hidden="true" viewBox="0 0 440 380">
              <g fill="none" stroke="#8c9ae4" strokeOpacity=".22">
                {[67, 115, 163].map((r) => (
                  <circle key={r} cx="220" cy="190" r={r} />
                ))}
              </g>
              <path
                d="M40 210L105 123 220 190 164 306 70 283 105 123 178 46 298 79 220 190 351 232 298 79 399 142 351 232 285 323 220 190 70 283M164 306L285 323M40 210L70 283M105 123L298 79"
                fill="none"
                stroke="#8899eb"
                strokeWidth="1.6"
              />
              {[
                [40, 210, 7],
                [105, 123, 17],
                [178, 46, 9],
                [298, 79, 20],
                [399, 142, 8],
                [351, 232, 14],
                [285, 323, 9],
                [164, 306, 14],
                [70, 283, 8],
                [220, 190, 28],
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r * 1.6}
                    fill={["#a599ff", "#4fe0c1", "#ffc67b"][i % 3]}
                    opacity=".14"
                  />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill={["#a599ff", "#4fe0c1", "#ffc67b"][i % 3]}
                    stroke="#19294b"
                    strokeWidth="3"
                  />
                </g>
              ))}
            </svg>
            <span>
              Explore the paper map <ArrowUpRight size={16} />
            </span>
          </Link>
        </section>
        <section className="features container">
          <div className="section-head">
            <p className="eyebrow">THE WORKFLOW</p>
            <h2>A more focused way to review literature.</h2>
            <p>
              Purpose-built tools for moving from initial questions to
              source-backed understanding.
            </p>
          </div>
          <div className="feature-grid">
            <article className="feature-card">
              <div className="feature-icon">
                <FileSearch size={21} />
              </div>
              <h3>Search existing studies</h3>
              <p>
                Retrieve real publications with citation information, author
                details, and links to the source.
              </p>
              <Link className="feature-foot" href="/research/new">
                Explore literature →
              </Link>
            </article>
            <article className="feature-card">
              <div className="feature-icon">
                <GitBranch size={21} />
              </div>
              <h3>Trace research connections</h3>
              <p>
                Follow how papers reference earlier work and connect across
                topics.
              </p>
              <Link className="feature-foot" href="/research/map">
                Open paper map →
              </Link>
            </article>
            <article className="feature-card">
              <div className="feature-icon">
                <ShieldCheck size={21} />
              </div>
              <h3>Challenge My Idea</h3>
              <p>
                Challenge research questions against closely related prior
                literature.
              </p>
              <Link className="feature-foot" href="/research/challenge">
                Start review →
              </Link>
            </article>
          </div>
        </section>
        <section className="example-section container">
          <div>
            <p className="eyebrow">TRY A SEARCH</p>
            <h2>Start with a topic.</h2>
            <p>Choose an example below or enter your own research question.</p>
          </div>
          <div className="example-list">
            {examples.map((e) => (
              <Link
                href={`/research/new?q=${encodeURIComponent(e.query)}`}
                key={e.title}
                className="example-row"
              >
                <span>
                  {e.title}
                  <small>{e.query}</small>
                </span>
                <ArrowUpRight size={18} />
              </Link>
            ))}
          </div>
        </section>
        <section className="bottom-cta container">
          <div>
            <h2>Research begins with good sources.</h2>
            <p>
              Open the research explorer and see what has already been
              published.
            </p>
          </div>
          <Link href="/research/new" className="primary-button">
            Start a search <ArrowRight size={17} />
          </Link>
        </section>
      </main>
      <footer className="footer container">
        <span>GapForge AI · Open-source research tools</span>
      </footer>
    </>
  );
}
