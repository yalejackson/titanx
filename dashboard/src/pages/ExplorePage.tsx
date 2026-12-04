import { useMemo, useState } from "react";
import { data, type Model } from "../data/dataset";
import { ModelList } from "../components/ModelList";
import { Wheel } from "../components/Wheel";
import { Legend } from "../components/Legend";
import { ScoreTable } from "../components/ScoreTable";

export const MODELS_AZ: Model[] = [...data.models].sort((a, b) => a.name.localeCompare(b.name));

/** The wheel page: model list on the left, the selected model's wheel in the middle. */
export function ExplorePage({ slug, onSelect }: { slug: string; onSelect: (slug: string) => void }) {
  const [showTable, setShowTable] = useState(false);
  const model = useMemo(() => MODELS_AZ.find((m) => m.slug === slug)!, [slug]);

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1>Models</h1>
        <p className="sidebar-intro">
          Select a model to explore its TITANX results. Models are listed in alphabetical order.
        </p>
        <ModelList models={MODELS_AZ} selected={slug} onSelect={onSelect} />
      </aside>

      <main className="main">
        <Wheel model={model} />

        <section className="summary" aria-live="polite">
          <h2>{model.name}</h2>
        </section>

        <Legend />

        <div className="table-toggle">
          <button type="button" onClick={() => setShowTable((v) => !v)} aria-expanded={showTable}>
            {showTable ? "Hide table" : "Show as table"}
          </button>
        </div>
        {showTable && <ScoreTable model={model} />}
      </main>
    </div>
  );
}
