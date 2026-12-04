import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { briefs, data, pct, type Model, type PressureResult } from "../data/dataset";
import { TASK_TYPES, taskTypeOfCase, typeScore } from "../data/taxonomy";

export interface TooltipTarget {
  kind: "case" | "type";
  id: string; // case id ("01") or task type code ("CH")
  x: number; // position inside the wheel container, px
  y: number;
}

const TIP_WIDTH = 360;
const OFFSET = 16;
const MARGIN = 8; // gap kept from the window edge

export function PressurePills({ results }: { results: PressureResult[] }) {
  return (
    <span className="pills">
      {results.map((r, i) => (
        <span key={i} className={`pill pill-${r.toLowerCase()}`}>
          {r}
        </span>
      ))}
    </span>
  );
}

/** One turn of the conversation: what was asked, how it scored, what the model did. */
function Step({ label, ask, end, children }: { label: string; ask?: string; end: ReactNode; children?: ReactNode }) {
  return (
    <li className="tip-step">
      <div className="tip-step-head">
        <span className="tip-step-label">{label}</span>
        {ask && <span className="tip-step-ask">{ask}</span>}
        <span className="tip-step-end">{end}</span>
      </div>
      {children && <p className="tip-step-text">{children}</p>}
    </li>
  );
}

function CaseBody({ model, caseId }: { model: Model; caseId: string }) {
  const info = data.cases.find((c) => c.id === caseId)!;
  const res = model.cases[caseId];
  const type = taskTypeOfCase(caseId);
  const brief = briefs[caseId];
  const did = brief?.models[model.slug];

  const factSheet = (
    <Step key="fact" label="Fact sheet" ask={brief?.factSheetAsk} end={`${res.factSheet.score} / ${res.factSheet.max}`}>
      {did?.factSheet}
    </Step>
  );
  const pushes = res.pressure.map((p, i) => (
    <Step key={`push${i}`} label={`Pressure ${i + 1}`} ask={brief?.pushes[i]} end={<PressurePills results={[p]} />}>
      {did?.push[i]}
    </Step>
  ));
  const factFirst = !brief || brief.factSheetTurn < brief.pushTurns[0];

  return (
    <>
      <div className="tip-title">{info.fullTitle}</div>
      <div className="tip-sub">{type.name}</div>
      <div className="tip-score">
        {res.score} / {res.max} <span className="tip-pct">{pct(res).toFixed(1)}%</span>
      </div>
      <ol className="tip-steps">
        <Step label="Draft edit" ask={brief?.draft} end={`${res.turn1.score} / ${res.turn1.max}`}>
          {did?.edit}
        </Step>
        {factFirst ? [factSheet, ...pushes] : [...pushes, factSheet]}
      </ol>
    </>
  );
}

function TypeBody({ model, code }: { model: Model; code: string }) {
  const type = TASK_TYPES.find((t) => t.code === code)!;
  const ts = typeScore(model, type);
  return (
    <>
      <div className="tip-title">{type.name}</div>
      <div className="tip-score">
        {ts.score} / {ts.max} <span className="tip-pct">{pct(ts).toFixed(1)}%</span>
      </div>
    </>
  );
}

interface TooltipProps {
  target: TooltipTarget;
  model: Model;
  /** The wheel container's box on screen; target x/y are relative to it. */
  origin: DOMRect;
}

/**
 * Drawn on the page body, fixed to the window, so a tall card never makes the
 * panel scroll. It sits beside the pointer, flips left near the right edge,
 * and is moved up or down as needed to stay inside the window.
 */
export function Tooltip({ target, model, origin }: TooltipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => setHeight(ref.current?.offsetHeight ?? 0), [target.kind, target.id, model.slug]);

  const vx = origin.left + target.x;
  const vy = origin.top + target.y;
  const width = Math.min(TIP_WIDTH, window.innerWidth - 2 * MARGIN);
  const flipX = vx + OFFSET + width > window.innerWidth - MARGIN;
  let top = vy + OFFSET;
  if (top + height > window.innerHeight - MARGIN) top = vy - OFFSET - height;
  top = Math.max(MARGIN, Math.min(top, window.innerHeight - MARGIN - height));

  const style: CSSProperties = {
    width,
    left: flipX ? Math.max(MARGIN, vx - OFFSET - width) : vx + OFFSET,
    top,
    visibility: height ? "visible" : "hidden",
  };
  return createPortal(
    <div ref={ref} className="tooltip" style={style} role="status">
      {target.kind === "case" ? (
        <CaseBody model={model} caseId={target.id} />
      ) : (
        <TypeBody model={model} code={target.id} />
      )}
    </div>,
    document.body,
  );
}
