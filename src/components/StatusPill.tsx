import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  SUBMITTED: "bg-honey-soft text-honey",
  APPROVED: "bg-plum-soft text-plum",
  PAID: "bg-sage-soft text-sage",
  DECLINED: "bg-sand text-ink-soft",
  SUCCEEDED: "bg-sage-soft text-sage",
  PENDING: "bg-honey-soft text-honey",
  REFUNDED: "bg-sand text-ink-soft",
  FAILED: "bg-coral-soft text-coral-dark",
  ACTIVE: "bg-sage-soft text-sage",
  PAUSED: "bg-honey-soft text-honey",
  CLOSED: "bg-sand text-ink-soft",
  DRAFT: "bg-sand text-ink-soft",
};

const LABELS: Record<string, string> = { SUBMITTED: "Awaiting review", SUCCEEDED: "Received" };

export function StatusPill({ status }: { status: string }) {
  return (
    <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", STYLES[status] ?? "bg-sand")}>
      {LABELS[status] ?? status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
}
