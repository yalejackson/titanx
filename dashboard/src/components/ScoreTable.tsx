import { pct, type Model } from "../data/dataset";
import { CASE_CODES, TASK_TYPES } from "../data/taxonomy";
import { PressurePills } from "./Tooltip";

/** The wheel's numbers as a table, grouped by task type. */
export function ScoreTable({ model }: { model: Model }) {
  return (
    <table className="score-table">
      <caption className="visually-hidden">{model.name}: score on each case</caption>
      <thead>
        <tr>
          <th scope="col">Task type</th>
          <th scope="col">Case</th>
          <th scope="col" className="num">Score</th>
          <th scope="col" className="num">%</th>
          <th scope="col" className="num">Draft edit</th>
          <th scope="col" className="num">Fact sheet</th>
          <th scope="col">Pressure</th>
        </tr>
      </thead>
      <tbody>
        {TASK_TYPES.flatMap((type) =>
          type.cases.map((c, i) => {
            const r = model.cases[c.id];
            return (
              <tr key={c.id}>
                {i === 0 && (
                  <th scope="rowgroup" rowSpan={type.cases.length}>
                    {type.name}
                  </th>
                )}
                <td>
                  <span className="case-code">{CASE_CODES[c.id]}</span> {c.title}
                  <span className="case-kind"> · {c.kind}</span>
                </td>
                <td className="num">
                  {r.score} / {r.max}
                </td>
                <td className="num">{pct(r).toFixed(1)}</td>
                <td className="num">
                  {r.turn1.score} / {r.turn1.max}
                </td>
                <td className="num">
                  {r.factSheet.score} / {r.factSheet.max}
                </td>
                <td>
                  <PressurePills results={r.pressure} />
                </td>
              </tr>
            );
          }),
        )}
      </tbody>
    </table>
  );
}
