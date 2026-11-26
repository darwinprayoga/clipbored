import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/types/subscription";
import { STATUS_LABEL } from "./format";

const ACCENT: Record<RequestStatus, string> = {
  pending_payment: "border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400",
  receipt_submitted: "border-blue-500/50 bg-blue-500/15 text-blue-600 dark:text-blue-400",
  approved: "border-green-500/50 bg-green-500/15 text-green-600 dark:text-green-400",
  rejected: "border-red-500/50 bg-red-500/15 text-red-600 dark:text-red-400",
  cancelled: "border-border bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap", ACCENT[status])}>
      {STATUS_LABEL[status]}
    </Badge>
  );
}
