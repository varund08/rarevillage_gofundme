import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  SUBMITTED: "bg-honey-soft text-honey",
  APPROVED: "bg-navy-soft text-navy",
  PAID: "bg-teal-soft text-teal",
  DECLINED: "bg-sand text-ink-soft",
  SUCCEEDED: "bg-teal-soft text-teal",
  PENDING: "bg-honey-soft text-honey",
  REFUNDED: "bg-sand text-ink-soft",
  FAILED: "bg-rose-soft text-rose-dark",
  ACTIVE: "bg-teal-soft text-teal",
  PAUSED: "bg-honey-soft text-honey",
  CLOSED: "bg-sand text-ink-soft",
  DRAFT: "bg-sand text-ink-soft",
  SENT: "bg-teal-soft text-teal",
  LOGGED: "bg-navy-soft text-navy",
};

const LABELS: Record<string, string> = { SUBMITTED: "Awaiting review", SUCCEEDED: "Received", LOGGED: "Logged (not sent)" };

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", STYLES[status] ?? "bg-sand")}>
      {LABELS[status] ?? status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
