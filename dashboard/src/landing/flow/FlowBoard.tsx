import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import Slab from "./Slab.tsx";
import { STAGE, groundTransform, project } from "./iso.ts";
import { FLOW_COLOR, NODES, type NodeId, ROUTES, type Step, TILES, type TileId, groundOf } from "./model.ts";

const DISC = { r: 27, depth: 10 };
const PLATFORM = { half: 82, z: 12, depth: 10 };
const TILE = { half: 31, depth: 9, lift: 5 };
const TOKEN_START = 0.18;
const TOKEN_STOP = 0.6;

const nodeIds = (Object.keys(NODES) as NodeId[]).sort((a, b) => NODES[a].gx + NODES[a].gy - (NODES[b].gx + NODES[b].gy));
const tileIds = Object.keys(TILES) as TileId[];

function nodeColor(step: Step, id: NodeId): string {
  const edge = step.edges.find((e) => e.from === id || e.to === id);
  return !edge || edge.kind === "message" ? "var(--color-accent)" : FLOW_COLOR[edge.kind];
}

function along(from: NodeId | TileId, to: NodeId | TileId, t: number, z = 0) {
  const a = groundOf(from);
  const b = groundOf(to);
  return project(a.gx + (b.gx - a.gx) * t, a.gy + (b.gy - a.gy) * t, z);
}

// Below this scale the board is cropped at the sides instead of shrunk further, so labels stay readable.
const MIN_SCALE = 0.6;

// Scales the fixed-size stage to its container width.
function useStageScale() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>(STAGE.width);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setWidth(el.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const scale = Math.max(width / STAGE.width, MIN_SCALE);
  return { ref, scale, offset: (width - STAGE.width * scale) / 2 };
}

function Edges({ step, animate }: { step: Step; animate: boolean }) {
  return (
    <g>
      {ROUTES.map(([from, to]) => {
        const a = along(from, to, 0);
        const b = along(from, to, 1);
        return <line key={`${from}-${to}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgb(255 255 255 / 0.07)" strokeWidth={1} />;
      })}
      {step.edges.map((edge) => {
        const a = along(edge.from, edge.to, 0);
        const b = along(edge.from, edge.to, 1);
        const color = FLOW_COLOR[edge.kind];
        const path = `M${a.x} ${a.y} L${b.x} ${b.y}`;
        return (
          <g key={`${edge.from}-${edge.to}`} style={{ color }}>
            <path d={path} stroke="currentColor" strokeOpacity={0.16} strokeWidth={6} strokeLinecap="round" />
            <path
              d={path}
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeDasharray={edge.kind === "message" ? "2 6" : "8 4"}
              style={{ animation: animate ? "flow-dash 900ms linear infinite" : undefined }}
            />
            {animate &&
              [0, 0.5].map((offset) => (
                <circle key={offset} r={3} fill="currentColor">
                  <animateMotion dur="1.6s" begin={`${-offset * 1.6}s`} repeatCount="indefinite" path={path} />
                </circle>
              ))}
          </g>
        );
      })}
    </g>
  );
}

function Objects({ step }: { step: Step }) {
  const h = PLATFORM.half;
  return (
    <g>
      <Slab
        shape={{ kind: "rect", x: -h, y: -h, w: h * 2, h: h * 2, r: 18 }}
        z={PLATFORM.z}
        depth={PLATFORM.depth}
        top="#14151d"
        side="#0a0b10"
        stroke="rgb(255 255 255 / 0.1)"
      />
      {tileIds.map((id) => {
        const lit = step.tiles.includes(id);
        const { gx, gy } = TILES[id];
        return (
          <g key={id} style={{ transform: `translateY(${lit ? -TILE.lift : 0}px)`, transition: "transform 500ms var(--ease-out-soft)" }}>
            <Slab
              shape={{ kind: "rect", x: gx - TILE.half, y: gy - TILE.half, w: TILE.half * 2, h: TILE.half * 2, r: 9 }}
              z={PLATFORM.z + TILE.depth}
              depth={TILE.depth}
              top={lit ? "#3d2014" : "#1a1b24"}
              side={lit ? "#24130b" : "#0e0f15"}
              stroke={lit ? "var(--color-accent)" : "rgb(255 255 255 / 0.09)"}
            />
          </g>
        );
      })}
      {nodeIds.map((id) => {
        const active = step.nodes.includes(id);
        const color = nodeColor(step, id);
        const { gx, gy } = NODES[id];
        return (
          <g key={id}>
            <Slab
              shape={{ kind: "circle", cx: gx, cy: gy, r: DISC.r }}
              z={DISC.depth}
              depth={DISC.depth}
              top={active ? `color-mix(in oklab, ${color} 26%, #15161d)` : "#13141b"}
              side={active ? `color-mix(in oklab, ${color} 14%, #0a0b0f)` : "#0a0b0f"}
              stroke={active ? color : "rgb(255 255 255 / 0.1)"}
            />
            {active && (
              <g transform={groundTransform(DISC.depth)}>
                <circle
                  cx={gx}
                  cy={gy}
                  r={DISC.r}
                  fill="none"
                  stroke={color}
                  vectorEffect="non-scaling-stroke"
                  style={{ transformBox: "fill-box", transformOrigin: "center", animation: "pulse-ring 2.2s var(--ease-out-soft) infinite" }}
                />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

function Labels({ step, compact, stepKey, animate }: { step: Step; compact: boolean; stepKey: number; animate: boolean }) {
  const token = step.edges.find((e) => e.token);
  const stop = token?.tokenStop ?? TOKEN_STOP;
  const tokenFrom = token && along(token.from, token.to, animate ? TOKEN_START : stop, 18);
  const tokenTo = token && along(token.from, token.to, stop, 18);

  return (
    <>
      {tileIds.map((id) => {
        const lit = step.tiles.includes(id);
        const p = project(TILES[id].gx, TILES[id].gy, PLATFORM.z + TILE.depth + (lit ? TILE.lift : 0));
        return (
          <span
            key={id}
            className={`num absolute rounded-md px-1.5 py-0.5 text-[10.5px] font-medium whitespace-nowrap transition-[background-color,color,top] duration-500 ${
              lit ? "bg-accent text-on-accent" : "bg-[#0e0f15] text-muted"
            }`}
            style={{ left: p.x, top: p.y, transform: "translate(-50%, -50%) scale(var(--ls))" }}
          >
            {TILES[id].label}
          </span>
        );
      })}

      {nodeIds.map((id) => {
        const { label, labelBelow, icon: Icon, gx, gy } = NODES[id];
        const active = step.nodes.includes(id);
        const color = nodeColor(step, id);
        const p = project(gx, gy, DISC.depth);
        // A zero-size anchor at the disc centre; the label and avatar hang off it.
        return (
          <div
            key={id}
            className="absolute size-0 transition-opacity duration-500"
            style={{ left: p.x, top: p.y, opacity: active ? 1 : 0.5 }}
          >
            <span
              className={`absolute left-0 -translate-x-1/2 rounded-lg border px-2 py-[3px] text-[12px] font-medium tracking-[-0.01em] whitespace-nowrap transition-colors duration-500 ${
                active ? "border-line-strong bg-[#0d0e14]/90 text-fg" : "border-transparent text-faint"
              } ${compact && !active ? "invisible" : ""} ${labelBelow ? "top-[24px] origin-top" : "bottom-[44px] origin-bottom"}`}
              style={{ transform: "scale(var(--ls))" }}
            >
              {label}
            </span>
            <span
              className="absolute bottom-[-6px] left-0 grid size-11 -translate-x-1/2 place-items-center rounded-[13px] border bg-[linear-gradient(180deg,#1c1d27,#111218)] transition-[border-color,box-shadow,color] duration-500"
              style={{
                color: active ? color : "var(--color-faint)",
                borderColor: active ? `color-mix(in oklab, ${color} 55%, transparent)` : "rgb(255 255 255 / 0.08)",
                boxShadow: active ? `0 8px 24px -6px color-mix(in oklab, ${color} 55%, transparent)` : "none",
              }}
            >
              <Icon className="size-5" strokeWidth={1.75} />
            </span>
          </div>
        );
      })}

      {token && tokenFrom && tokenTo && (
        <span
          key={stepKey}
          className="num absolute top-0 left-0 rounded-full px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[#0b0c11] shadow-[0_6px_20px_-4px_rgb(0_0_0/0.6)]"
          style={
            {
              background: FLOW_COLOR[token.kind],
              "--ax": `${tokenFrom.x}px`,
              "--ay": `${tokenFrom.y}px`,
              "--bx": `${tokenTo.x}px`,
              "--by": `${tokenTo.y}px`,
              translate: `${tokenTo.x}px ${tokenTo.y}px`,
              transform: "translate(-50%, -50%) scale(var(--ls))",
              animation: animate ? "token-move 1.8s var(--ease-out-soft) both" : undefined,
            } as CSSProperties
          }
        >
          {token.token}
        </span>
      )}
    </>
  );
}

// The isometric money-flow board: actors on discs, protocols as tiles, active flows animated for the current step.
export default function FlowBoard({ step, stepKey, animate }: { step: Step; stepKey: number; animate: boolean }) {
  const { ref, scale, offset } = useStageScale();
  // Text shrinks less than the board so it stays legible on small screens.
  const labelScale = Math.min(1.3, Math.max(1, 0.75 / scale));
  const cropped = offset < 0;
  const h = 185;

  return (
    <div
      ref={ref}
      className="relative w-full overflow-x-clip select-none"
      style={{
        height: STAGE.height * scale,
        maskImage: cropped ? "linear-gradient(90deg, transparent, black 10%, black 90%, transparent)" : undefined,
      }}
      aria-hidden
    >
      <div
        className="absolute top-0 origin-top-left"
        style={{ left: offset, width: STAGE.width, height: STAGE.height, transform: `scale(${scale})`, "--ls": labelScale } as CSSProperties}
      >
        <svg width={STAGE.width} height={STAGE.height} viewBox={`0 0 ${STAGE.width} ${STAGE.height}`} className="absolute inset-0 overflow-visible">
          <defs>
            <pattern id="board-dots" width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="1.1" fill="rgb(255 255 255 / 0.09)" />
            </pattern>
            <linearGradient id="board-top" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#12131a" />
              <stop offset="1" stopColor="#0c0d12" />
            </linearGradient>
          </defs>
          <Slab
            shape={{ kind: "rect", x: -h, y: -h, w: h * 2, h: h * 2, r: 34 }}
            z={0}
            depth={16}
            top="url(#board-top)"
            side="#07080b"
            stroke="rgb(255 255 255 / 0.09)"
            pattern="url(#board-dots)"
          />
          <Edges step={step} animate={animate} />
          <Objects step={step} />
        </svg>
        <Labels step={step} compact={scale < 0.7} stepKey={stepKey} animate={animate} />
      </div>
    </div>
  );
}
