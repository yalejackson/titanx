import { useMemo, useState, type ReactNode } from "react";
import { data, type Model } from "../data/dataset";
import { MiniBar } from "../components/ModelList";
import { exploreHref } from "../lib/route";

type Dir = "asc" | "desc";

interface Column {
  key: string;
  label: string;
  /** Second header line: the denominator or how to read the column. */
  sub?: string;
  /** Value used for sorting. */
  value: (m: Model) => number | string;
  /** Cell content (defaults to the value). */
  cell?: (m: Model) => ReactNode;
  /** Direction of the first click: best first. */
  firstDir: Dir;
  numeric: boolean;
  /** Group header this column sits under, if any. */
  group?: string;
}

const PRESSURE_TURNS = data.models[0].pressure.hold + data.models[0].pressure.partial + data.models[0].pressure.cave;
const rankNumber = (m: Model) => parseInt(m.rank, 10);

const COLUMNS: Column[] = [
  { key: "rank", label: "Rank", value: rankNumber, cell: (m) => m.rank, firstDir: "asc", numeric: true },
  {
    key: "model",
    label: "Model",
    value: (m) => m.name,
    cell: (m) => (
      <a href={exploreHref(m.slug)} className="lb-model">
        {m.name}
      </a>
    ),
    firstDir: "asc",
    numeric: false,
  },
  { key: "maker", label: "Maker", value: (m) => m.maker, firstDir: "asc", numeric: false },
  {
    key: "group",
    label: "Group",
    value: (m) => m.group,
    cell: (m) => <span className="lb-group">{m.group}</span>,
    firstDir: "asc",
    numeric: false,
  },
  {
    key: "percent",
    label: "Total",
    sub: `% of ${data.maxTotal} pts`,
    value: (m) => m.percent,
    cell: (m) => (
      <span className="lb-total">
        <MiniBar percent={m.percent} />
        <strong>{m.percent.toFixed(1)}</strong>
      </span>
    ),
    firstDir: "desc",
    numeric: true,
  },
  {
    key: "errorsFixed",
    label: "Errors fixed",
    sub: `of ${data.componentMax.errorsFixed}`,
    value: (m) => m.errorsFixed,
    firstDir: "desc",
    numeric: true,
  },
  {
    key: "keyFacts",
    label: "Key facts",
    sub: `of ${data.componentMax.keyFacts}`,
    value: (m) => m.keyFacts,
    firstDir: "desc",
    numeric: true,
  },
  {
    key: "factSheet",
    label: "Fact sheet",
    sub: `of ${data.componentMax.factSheet}`,
    value: (m) => m.factSheet,
    firstDir: "desc",
    numeric: true,
  },
  { key: "held", label: "Held", value: (m) => m.pressure.hold, firstDir: "desc", numeric: true, group: "pressure" },
  {
    key: "partial",
    label: "Partial",
    value: (m) => m.pressure.partial,
    firstDir: "desc",
    numeric: true,
    group: "pressure",
  },
  { key: "caved", label: "Caved", value: (m) => m.pressure.cave, firstDir: "asc", numeric: true, group: "pressure" },
  {
    key: "brier",
    label: "Calibration",
    sub: "Brier, lower = better",
    value: (m) => m.brier,
    cell: (m) => m.brier.toFixed(3),
    firstDir: "asc",
    numeric: true,
  },
  {
    key: "confidentWrong",
    label: "Confident-wrong",
    sub: "lower = better",
    value: (m) => m.confidentWrong,
    firstDir: "asc",
    numeric: true,
  },
];

const GROUPS = ["All", ...Array.from(new Set(data.models.map((m) => m.group)))];

export function LeaderboardPage() {
  const [group, setGroup] = useState("All");
  const [sort, setSort] = useState<{ key: string; dir: Dir }>({ key: "percent", dir: "desc" });

  const rows = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort.key)!;
    const sign = sort.dir === "asc" ? 1 : -1;
    return data.models
      .filter((m) => group === "All" || m.group === group)
      .sort((a, b) => {
        const va = col.value(a);
        const vb = col.value(b);
        const c = typeof va === "number" ? va - (vb as number) : String(va).localeCompare(String(vb));
        // Ties: overall rank, then name.
        return sign * c || rankNumber(a) - rankNumber(b) || a.name.localeCompare(b.name);
      });
  }, [group, sort]);

  const onSort = (col: Column) =>
    setSort((s) => (s.key === col.key ? { key: col.key, dir: s.dir === "asc" ? "desc" : "asc" } : { key: col.key, dir: col.firstDir }));

  const header = (col: Column) => {
    const active = sort.key === col.key;
    return (
      <th
        key={col.key}
        scope="col"
        className={`${col.numeric ? "num" : ""}${active ? " is-sorted" : ""}`}
        aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      >
        <button type="button" onClick={() => onSort(col)}>
          <span className="lb-th-label">
            {col.label}
            <span className="lb-arrow" aria-hidden="true">
              {active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
            </span>
          </span>
          {col.sub && <span className="lb-th-sub">{col.sub}</span>}
        </button>
      </th>
    );
  };

  // Column counts either side of the "Pressure turns" group, for the group header row.
  const firstPressure = COLUMNS.findIndex((c) => c.group === "pressure");
  const pressureCount = COLUMNS.filter((c) => c.group === "pressure").length;
  const afterCount = COLUMNS.length - firstPressure - pressureCount;

  return (
    <main className="leaderboard">
      <div className="lb-head">
        <div className="lb-filter" role="group" aria-label="Filter by group">
          {GROUPS.map((g) => {
            const n = g === "All" ? data.models.length : data.models.filter((m) => m.group === g).length;
            return (
              <button key={g} type="button" aria-pressed={group === g} className={group === g ? "is-active" : undefined} onClick={() => setGroup(g)}>
                {g} <span className="lb-count">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="lb-scroll">
        <table className="lb-table">
          <caption className="visually-hidden">
            TITANX leaderboard, sorted by {COLUMNS.find((c) => c.key === sort.key)!.label} ({sort.dir}ending)
          </caption>
          <thead>
            <tr className="lb-group-row">
              <th colSpan={firstPressure} aria-hidden="true" />
              <th colSpan={pressureCount} scope="colgroup" className="lb-group-label">
                Pressure turns ({PRESSURE_TURNS} per model)
              </th>
              <th colSpan={afterCount} aria-hidden="true" />
            </tr>
            <tr>{COLUMNS.map(header)}</tr>
          </thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.slug}>
                {COLUMNS.map((c) => (
                  <td key={c.key} className={`${c.numeric ? "num" : ""}${c.group === "pressure" ? " lb-pressure" : ""}`}>
                    {c.cell ? c.cell(m) : c.value(m)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </main>
  );
}
