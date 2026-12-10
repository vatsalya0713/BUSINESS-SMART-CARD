import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "success" | "warning" | "info" | "danger" | "violet" | "primary";

const toneClass: Record<Tone, string> = {
  neutral: "bg-muted text-muted-foreground",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  info: "bg-info/10 text-info",
  danger: "bg-destructive/10 text-destructive",
  violet: "bg-violet/10 text-violet dark:text-violet-300",
  primary: "bg-primary/10 text-primary",
};

/** Map of every status string used in the product to a visual tone. */
const STATUS_TONES: Record<string, Tone> = {
  // cards
  draft: "neutral",
  published: "success",
  unpublished: "warning",
  archived: "neutral",
  // leads
  new: "primary",
  contacted: "info",
  qualified: "violet",
  proposal_sent: "warning",
  converted: "success",
  lost: "danger",
  completed: "success",
  // generic
  active: "success",
  invited: "info",
  suspended: "danger",
  deactivated: "neutral",
  trial: "info",
  trialing: "info",
  past_due: "danger",
  canceled: "neutral",
  paid: "success",
  open: "warning",
  failed: "danger",
  refunded: "neutral",
  succeeded: "success",
  processing: "info",
  printed: "violet",
  shipped: "info",
  delivered: "success",
  cancelled: "neutral",
  accepted: "success",
  expired: "neutral",
  revoked: "danger",
  resolved: "success",
  closed: "neutral",
  not_created: "neutral",
  disabled: "danger",
  info: "info",
  warning: "warning",
  critical: "danger",
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "danger",
  free: "neutral",
  premium: "violet",
};

export function statusLabel(status: string) {
  return status.replace(/[_-]/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function StatusBadge({ status, tone, className, dot = true }: { status: string; tone?: Tone; className?: string; dot?: boolean }) {
  const t = tone ?? STATUS_TONES[status] ?? "neutral";
  return (
    <Badge variant="secondary" className={cn("gap-1.5 border-0 font-medium", toneClass[t], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {statusLabel(status)}
    </Badge>
  );
}
