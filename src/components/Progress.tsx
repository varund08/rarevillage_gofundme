import { formatCents, percent } from "@/lib/money";

export function ProgressBar({ value, max, size = "md" }: { value: number; max: number; size?: "sm" | "md" }) {
  const pct = percent(value, max);
  return (
    <div
      className={`w-full rounded-full bg-sand overflow-hidden ${size === "sm" ? "h-1.5" : "h-2.5"}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-teal transition-[width] duration-700" style={{ width: `${Math.max(pct, value > 0 ? 2 : 0)}%` }} />
    </div>
  );
}

export function RaisedLine({ raised, goal, donors }: { raised: number; goal: number; donors?: number }) {
  return (
    <div>
      <p>
        <span className="font-serif text-3xl">{formatCents(raised, { whole: true })}</span>
        {goal > 0 && <span className="text-ink-soft"> raised of {formatCents(goal, { whole: true })}</span>}
      </p>
      <div className="mt-3"><ProgressBar value={raised} max={goal} /></div>
      {donors !== undefined && donors > 0 && (
        <p className="mt-2 text-sm text-ink-soft">{donors.toLocaleString()} {donors === 1 ? "gift" : "gifts"}</p>
      )}
    </div>
  );
}
