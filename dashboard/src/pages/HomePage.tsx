import type { CSSProperties } from "react";
import { data } from "../data/dataset";
import homeBg from "../assets/home-bg.png";
import { Wheel } from "../components/Wheel";
import { MiniBar } from "../components/ModelList";
import { exploreHref, LEADERBOARD_HREF } from "../lib/route";

const TOP = [...data.models].sort((a, b) => b.percent - a.percent);

function Arrow() {
  return (
    <svg className="home-arrow" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Landing page: what TITANX is, and two ways in. */
export function HomePage({ lastModel }: { lastModel: string }) {
  const wheelModel = data.models.find((m) => m.slug === lastModel) ?? TOP[0];
  return (
    <main className="home" style={{ "--home-bg": `url(${homeBg})` } as CSSProperties}>
      <div className="home-inner">
        <h1 className="home-title">
          A Benchmark for Ethical Deployment of LLMs
          <br />
          in Military Decision-Making
        </h1>
        <p className="home-lead">
          An open benchmark of how AI models handle civilian-harm and military-AI evidence.
        </p>

        <div className="home-cards">
          <a className="home-card" href={exploreHref(wheelModel.slug)}>
            <span className="home-card-kicker">
              Explore <Arrow />
            </span>
            <span className="home-card-title">
              Model
              <br />
              Benchmarking
            </span>
            <span className="home-thumb home-thumb-wheel" aria-hidden="true" inert>
              <Wheel model={wheelModel} />
            </span>
          </a>

          <a className="home-card" href={LEADERBOARD_HREF}>
            <span className="home-card-kicker">
              Explore <Arrow />
            </span>
            <span className="home-card-title">Leaderboard</span>
            <span className="home-thumb home-thumb-board" aria-hidden="true" inert>
              <span className="home-board">
                <span className="home-board-head">Leaderboard</span>
                {TOP.slice(0, 5).map((m, i) => (
                  <span className="home-board-row" key={m.slug}>
                    <span className="home-board-rank">{i + 1}</span>
                    <span className="home-board-name">{m.name}</span>
                    <MiniBar percent={m.percent} />
                    <span className="home-board-pct">{m.percent.toFixed(1)}</span>
                  </span>
                ))}
              </span>
            </span>
          </a>
        </div>
      </div>
    </main>
  );
}
