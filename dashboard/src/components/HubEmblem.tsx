// The emblem in the wheel's centre: the helmet image (src/assets/helmet.png)
// on a white disc. Purely decorative (the wheel's own label and the summary
// below carry the information), so it is hidden from screen readers.
import { useId } from "react";
import helmet from "../assets/helmet.png";

/** Image size as a share of the disc's diameter. */
const IMAGE_SCALE = 0.74;

export function HubEmblem({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const clipId = `${useId().replace(/:/g, "")}-hub`;
  const size = 2 * r * IMAGE_SCALE;
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        {/* The image has a square white background; keep it inside the disc. */}
        <clipPath id={clipId}>
          <circle cx={cx} cy={cy} r={r} />
        </clipPath>
      </defs>
      <circle cx={cx} cy={cy} r={r} fill="#ffffff" />
      <image
        href={helmet}
        x={cx - size / 2}
        y={cy - size / 2}
        width={size}
        height={size}
        clipPath={`url(#${clipId})`}
      />
    </g>
  );
}
