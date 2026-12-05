import type { CSSProperties } from "react";
import { groundTransform } from "./iso.ts";

type Shape = { kind: "rect"; x: number; y: number; w: number; h: number; r: number } | { kind: "circle"; cx: number; cy: number; r: number };

type Props = {
  shape: Shape;
  z: number;
  depth: number;
  top: string;
  side: string;
  stroke: string;
  pattern?: string;
};

const SIDE_STEP = 1.5;
const TRANSITION: CSSProperties = { transition: "fill 500ms ease, stroke 500ms ease" };

function ShapeEl({ shape, z, style }: { shape: Shape; z: number; style: CSSProperties }) {
  const common = { transform: groundTransform(z), style, vectorEffect: "non-scaling-stroke" as const };
  return shape.kind === "rect" ? (
    <rect {...common} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r} />
  ) : (
    <circle {...common} cx={shape.cx} cy={shape.cy} r={shape.r} />
  );
}

// An extruded ground shape: stacked copies form the side wall, the top face sits at height z.
export default function Slab({ shape, z, depth, top, side, stroke, pattern }: Props) {
  const layers: number[] = [];
  for (let d = depth; d > 0; d -= SIDE_STEP) layers.push(z - d);

  return (
    <g>
      {layers.map((layerZ, i) => (
        <ShapeEl
          key={layerZ}
          shape={shape}
          z={layerZ}
          style={{ ...TRANSITION, fill: side, stroke: i === 0 ? stroke : "none", strokeWidth: 1, strokeOpacity: 0.5 }}
        />
      ))}
      <ShapeEl shape={shape} z={z} style={{ ...TRANSITION, fill: top, stroke, strokeWidth: 1 }} />
      {pattern && <ShapeEl shape={shape} z={z} style={{ fill: pattern, stroke: "none" }} />}
    </g>
  );
}
