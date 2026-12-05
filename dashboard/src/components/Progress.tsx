// Thin progress track; the value is also given as text next to it by callers, never by color alone.
export default function Progress({ value, max, color = "var(--color-accent)", label }: { value: number; max: number; color?: string; label: string }) {
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line-strong" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div className="h-full rounded-full transition-[width] duration-700 ease-(--ease-out-soft)" style={{ width: `${ratio * 100}%`, background: color }} />
    </div>
  );
}
