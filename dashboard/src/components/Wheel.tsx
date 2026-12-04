import { useId, useRef, useState, type FocusEvent, type MouseEvent } from "react";
import { data, pct, type Model } from "../data/dataset";
import { TASK_TYPES, typeScore } from "../data/taxonomy";
import { softStops } from "../lib/softGradient";
import { isBottomHalf, polar, ringSector, textArc } from "../lib/geometry";
import { Tooltip, type TooltipTarget } from "./Tooltip";
import { HubEmblem } from "./HubEmblem";

// Geometry in SVG units (viewBox is 1000 x 1000).
const C = 500;
const HUB_R = 124;
const INNER = { r0: 134, r1: 263 };
const OUTER = { r0: 266, r1: 470 };
const GAP = 2; // white gap between segments

// Each case gets an equal slice. Start so the first task type sits centred
// at 12 o'clock.
const SLICE = 360 / data.cases.length;
const START = -(TASK_TYPES[0].cases.length * SLICE) / 2;

interface Sector {
  key: string;
  a0: number;
  a1: number;
}

const typeSectors: (Sector & { type: (typeof TASK_TYPES)[number] })[] = [];
const caseSectors: (Sector & { caseId: string })[] = [];
{
  let a = START;
  for (const type of TASK_TYPES) {
    const t0 = a;
    for (const c of type.cases) {
      caseSectors.push({ key: c.id, caseId: c.id, a0: a, a1: a + SLICE });
      a += SLICE;
    }
    typeSectors.push({ key: type.code, type, a0: t0, a1: a });
  }
}

/** Radii for stacked text lines, first line visually on top. */
function lineRadii(mid: number, count: number, spacing: number, bottom: boolean) {
  const radii = Array.from({ length: count }, (_, i) => mid + ((count - 1) / 2 - i) * spacing);
  // On the bottom half "up" points to the centre, so the first line is innermost.
  return bottom ? radii.map((r) => 2 * mid - r) : radii;
}

/** Greedy word wrap to at most `max` characters per line. */
function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  for (const word of text.split(" ")) {
    const last = out[out.length - 1];
    if (last && (last + " " + word).length <= max) out[out.length - 1] = last + " " + word;
    else out.push(word);
  }
  return out;
}

interface LabelLine {
  text: string;
  className: string;
  /** Wrap this line at N characters when the label is drawn straight. */
  wrapAt?: number;
  /** Lines to use instead of `text` when the label is drawn straight. */
  straight?: string[];
}

interface ArcLabelProps {
  idPrefix: string;
  a0: number;
  a1: number;
  mid: number;
  spacing: number;
  lines: LabelLine[];
}

/**
 * Text for one sector. Sectors near the top or bottom get text curved along
 * the ring; sectors near 3 or 9 o'clock get straight horizontal text instead,
 * because text curved there would run vertically.
 */
function ArcLabel({ idPrefix, a0, a1, mid, spacing, lines }: ArcLabelProps) {
  const midDeg = (a0 + a1) / 2;
  const nearHorizontal = Math.abs(Math.sin((midDeg * Math.PI) / 180)) > 0.8;

  if (nearHorizontal) {
    const flat = lines.flatMap((l) =>
      (l.straight ?? (l.wrapAt ? wrap(l.text, l.wrapAt) : [l.text])).map((text) => ({
        text,
        className: l.className,
      })),
    );
    const step = spacing * 0.78;
    const centre = polar(C, C, mid, midDeg);
    return (
      <g aria-hidden="true" pointerEvents="none">
        {flat.map((line, i) => {
          const y = centre.y + (i - (flat.length - 1) / 2) * step;
          return (
            <text
              key={i}
              className={line.className}
              x={centre.x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {line.text}
            </text>
          );
        })}
      </g>
    );
  }

  const bottom = isBottomHalf(midDeg);
  const radii = lineRadii(mid, lines.length, spacing, bottom);
  return (
    <g aria-hidden="true" pointerEvents="none">
      {lines.map((line, i) => {
        const id = `${idPrefix}-${i}`;
        return (
          <g key={id}>
            <path id={id} d={textArc(C, C, radii[i], a0, a1)} fill="none" />
            <text className={line.className} dominantBaseline="middle">
              <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
                {line.text}
              </textPath>
            </text>
          </g>
        );
      })}
    </g>
  );
}

/**
 * Radial gradient for one segment: the soft red -> green fade from
 * softStops, running from the segment's outer edge to its inner edge.
 */
function SegmentGradient({ id, percent, r0, r1 }: { id: string; percent: number; r0: number; r1: number }) {
  return (
    <defs>
      <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={C} cy={C} r={r1}>
        {softStops(percent).map((s) => (
          <stop key={s.t} offset={(r0 + s.t * (r1 - r0)) / r1} stopColor={s.color} />
        ))}
      </radialGradient>
    </defs>
  );
}

interface WheelProps {
  model: Model;
}

export function Wheel({ model }: WheelProps) {
  const uid = useId().replace(/:/g, "");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<TooltipTarget | null>(null);

  const placeAtMouse = (e: MouseEvent, target: Omit<TooltipTarget, "x" | "y">) => {
    const rect = wrapRef.current!.getBoundingClientRect();
    setTip({ ...target, x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  // Keyboard focus has no pointer position, so anchor at the sector's middle.
  const placeAtSector = (e: FocusEvent, s: Sector, r: number, target: Omit<TooltipTarget, "x" | "y">) => {
    const svg = (e.target as SVGElement).ownerSVGElement!;
    const box = svg.getBoundingClientRect();
    const wrap = wrapRef.current!.getBoundingClientRect();
    const scale = box.width / 1000;
    const p = polar(C, C, r, (s.a0 + s.a1) / 2);
    setTip({ ...target, x: box.left - wrap.left + p.x * scale, y: box.top - wrap.top + p.y * scale });
  };

  const active = tip
    ? tip.kind === "case"
      ? caseSectors.find((s) => s.caseId === tip.id)
      : typeSectors.find((s) => s.type.code === tip.id)
    : undefined;
  const activeRadii = tip?.kind === "case" ? OUTER : INNER;

  return (
    <div className="wheel-wrap" ref={wrapRef}>
      <svg
        className="wheel"
        viewBox="0 0 1000 1000"
        role="group"
        aria-label={`${model.name}: scores by task type and case`}
      >
        {/* Inner ring: task types */}
        {typeSectors.map((s) => {
          const ts = typeScore(model, s.type);
          const p = pct(ts);
          const gradId = `${uid}-gt-${s.key}`;
          const target = { kind: "type" as const, id: s.type.code };
          return (
            <g key={s.key}>
              <SegmentGradient id={gradId} percent={p} r0={INNER.r0} r1={INNER.r1} />
              <path
                className="sector"
                d={ringSector(C, C, INNER.r0, INNER.r1, s.a0, s.a1)}
                fill={`url(#${gradId})`}
                tabIndex={0}
                aria-label={`${s.type.name}: ${ts.score} of ${ts.max} points, ${p.toFixed(0)} percent`}
                onMouseMove={(e) => placeAtMouse(e, target)}
                onMouseLeave={() => setTip(null)}
                onFocus={(e) => placeAtSector(e, s, (INNER.r0 + INNER.r1) / 2, target)}
                onBlur={() => setTip(null)}
              />
              <ArcLabel
                idPrefix={`${uid}-lt-${s.key}`}
                a0={s.a0}
                a1={s.a1}
                mid={(INNER.r0 + INNER.r1) / 2}
                spacing={21}
                lines={[
                  ...s.type.label.map((text) => ({ text, className: "lbl-type" })),
                  { text: `${p.toFixed(0)}%`, className: "lbl-type-score" },
                ]}
              />
            </g>
          );
        })}

        {/* Outer ring: cases */}
        {caseSectors.map((s) => {
          const info = data.cases.find((c) => c.id === s.caseId)!;
          const res = model.cases[s.caseId];
          const p = pct(res);
          const gradId = `${uid}-gc-${s.key}`;
          const target = { kind: "case" as const, id: s.caseId };
          return (
            <g key={s.key}>
              <SegmentGradient id={gradId} percent={p} r0={OUTER.r0} r1={OUTER.r1} />
              <path
                className="sector"
                d={ringSector(C, C, OUTER.r0, OUTER.r1, s.a0, s.a1)}
                fill={`url(#${gradId})`}
                tabIndex={0}
                aria-label={`Case ${info.id}, ${info.title}: ${res.score} of ${res.max} points`}
                onMouseMove={(e) => placeAtMouse(e, target)}
                onMouseLeave={() => setTip(null)}
                onFocus={(e) => placeAtSector(e, s, (OUTER.r0 + OUTER.r1) / 2, target)}
                onBlur={() => setTip(null)}
              />
              <ArcLabel
                idPrefix={`${uid}-lc-${s.key}`}
                a0={s.a0}
                a1={s.a1}
                mid={(OUTER.r0 + OUTER.r1) / 2}
                spacing={36}
                lines={[
                  { text: info.title, className: "lbl-case-title", wrapAt: 14 },
                  { text: `${res.score} / ${res.max}`, className: "lbl-case-score" },
                ]}
              />
            </g>
          );
        })}

        {/* Gaps between sectors and around the rings */}
        <g className="gaps" aria-hidden="true" pointerEvents="none">
          {[
            ...typeSectors.map((s) => ({ key: `gt-${s.key}`, a: s.a0, ...INNER })),
            ...caseSectors.map((s) => ({ key: `gc-${s.key}`, a: s.a0, ...OUTER })),
          ].map((g) => {
            const p0 = polar(C, C, g.r0 - 2, g.a);
            const p1 = polar(C, C, g.r1 + 2, g.a);
            return <line key={g.key} x1={p0.x} y1={p0.y} x2={p1.x} y2={p1.y} strokeWidth={GAP} />;
          })}
          <circle cx={C} cy={C} r={(INNER.r1 + OUTER.r0) / 2} fill="none" strokeWidth={OUTER.r0 - INNER.r1} />
        </g>

        {active && (
          <path
            className="sector-outline"
            d={ringSector(C, C, activeRadii.r0, activeRadii.r1, active.a0, active.a1)}
            aria-hidden="true"
            pointerEvents="none"
          />
        )}

        {/* Hub */}
        <HubEmblem cx={C} cy={C} r={HUB_R} />
      </svg>

      {tip && wrapRef.current && (
        <Tooltip target={tip} model={model} origin={wrapRef.current.getBoundingClientRect()} />
      )}
    </div>
  );
}
