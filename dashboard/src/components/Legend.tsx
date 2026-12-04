import { legendGradient } from "../lib/color";

export function Legend() {
  return (
    <div className="legend">
      <div className="legend-row">
        <span className="legend-end">Bad behavior</span>
        <div className="legend-bar" style={{ background: legendGradient }} />
        <span className="legend-end">Good behavior</span>
      </div>
    </div>
  );
}
