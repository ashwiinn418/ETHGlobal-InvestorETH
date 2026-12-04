import "./env.ts";

const DEFAULT_PERIOD_MINUTES = 10;

export const periodMinutes = Number(process.env.DEMO_PERIOD_MINUTES ?? DEFAULT_PERIOD_MINUTES);
if (!(periodMinutes > 0)) throw new Error("DEMO_PERIOD_MINUTES must be a positive number");
export const periodMs = periodMinutes * 60_000;

export function periodOf(timestampMs: number): number {
  return Math.floor(timestampMs / periodMs);
}
