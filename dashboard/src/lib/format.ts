// tUSDC is a 6-decimal HTS token; ledgers and messages carry base units.
const TUSDC = 1_000_000;

const amountFormat = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const compactFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const tusdc = (baseUnits: number) => amountFormat.format(baseUnits / TUSDC);
export const tusdcShort = (baseUnits: number) => compactFormat.format(baseUnits / TUSDC);
export const pct = (ratio: number) => `${Math.round(ratio * 100)}%`;

// Mirror node consensus timestamps are "seconds.nanos"; messages carry ISO strings.
export function toMs(time: string): number {
  return /^\d+\.\d+$/.test(time) ? Number(time) * 1000 : Date.parse(time);
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
  ["second", 1000],
];

export function timeAgo(ms: number, now = Date.now()): string {
  const diff = ms - now;
  for (const [unit, size] of UNITS) {
    if (Math.abs(diff) >= size || unit === "second") return relative.format(Math.round(diff / size), unit);
  }
  return "";
}

const dateTime = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });
export const fullTime = (ms: number) => dateTime.format(ms);

export const shortName = (ensName: string) => ensName.split(".")[0] ?? ensName;
export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;
