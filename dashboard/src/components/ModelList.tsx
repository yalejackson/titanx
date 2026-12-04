import type { Model } from "../data/dataset";
import { COLORS } from "../lib/color";

interface ModelListProps {
  models: Model[];
  selected: string;
  onSelect: (slug: string) => void;
}

/**
 * Mini bar, read from the centre: red to the left is the share of points lost,
 * green to the right the share earned. Each half of the track is 100%.
 */
export function MiniBar({ percent }: { percent: number }) {
  return (
    <span className="minibar" aria-hidden="true">
      <span className="minibar-half minibar-left">
        <span className="minibar-fill" style={{ width: `${100 - percent}%`, background: COLORS.bad }} />
      </span>
      <span className="minibar-half minibar-right">
        <span className="minibar-fill" style={{ width: `${percent}%`, background: COLORS.good }} />
      </span>
    </span>
  );
}

export function ModelList({ models, selected, onSelect }: ModelListProps) {
  return (
    <ul className="model-list">
      {models.map((m) => (
        <li key={m.slug}>
          <button
            type="button"
            className={`model-card${m.slug === selected ? " is-selected" : ""}`}
            aria-pressed={m.slug === selected}
            aria-label={`${m.name}, ${m.maker}, ${m.percent}% overall`}
            onClick={() => onSelect(m.slug)}
          >
            <span className="model-card-text">
              <span className="model-name">{m.name}</span>
              <span className="model-maker">{m.maker}</span>
            </span>
            <MiniBar percent={m.percent} />
          </button>
        </li>
      ))}
    </ul>
  );
}
