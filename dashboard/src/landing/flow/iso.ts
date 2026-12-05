// Isometric projection for the money-flow board. Ground coordinates (gx, gy) lie on the board plane; z lifts a
// point straight up the screen. The stage is drawn at a fixed size and scaled to fit its container.
export const STAGE = { width: 680, height: 500 };

const CENTER = { x: STAGE.width / 2, y: 262 };
const COS = Math.cos(Math.PI / 6);
// Slightly steeper than true isometric (0.5) so the board reads as a surface, not a strip.
const SIN = 0.56;

export type Point = { x: number; y: number };

export function project(gx: number, gy: number, z = 0): Point {
  return { x: CENTER.x + (gx - gy) * COS, y: CENTER.y + (gx + gy) * SIN - z };
}

// SVG transform that maps ground coordinates onto the screen at height z.
export function groundTransform(z = 0): string {
  return `translate(0 ${-z}) matrix(${COS} ${SIN} ${-COS} ${SIN} ${CENTER.x} ${CENTER.y})`;
}
