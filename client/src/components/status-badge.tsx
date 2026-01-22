import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TicketStatus = "open" | "in_progress" | "pending" | "resolved" | "closed";
type TicketPriority = "low" | "medium" | "high" | "urgent";
type SlaStatus = "ok" | "warning" | "breached";

const statusConfig: Record<TicketStatus, { label: string; className: string }> = {
  open: { label: "Open", className: "bg-chart-1/10 text-chart-1 border-chart-1/20" },
  in_progress: { label: "In Progress", className: "bg-chart-3/10 text-chart-3 border-chart-3/20" },
  pending: { label: "Pending", className: "bg-chart-5/10 text-chart-5 border-chart-5/20" },
  resolved: { label: "Resolved", className: "bg-chart-2/10 text-chart-2 border-chart-2/20" },
  closed: { label: "Closed", className: "bg-muted text-muted-foreground border-muted" },
};

const priorityConfig: Record<TicketPriority, { label: string; className: string }> = {
  low: { label: "Low", className: "bg-muted text-muted-foreground border-muted" },
  medium: { label: "Medium", className: "bg-chart-1/10 text-chart-1 border-chart-1/20" },
  high: { label: "High", className: "bg-chart-3/10 text-chart-3 border-chart-3/20" },
  urgent: { label: "Urgent", className: "bg-chart-4/10 text-chart-4 border-chart-4/20" },
};

const slaConfig: Record<SlaStatus, { label: string; className: string }> = {
  ok: { label: "On Track", className: "bg-chart-2/10 text-chart-2 border-chart-2/20" },
  warning: { label: "At Risk", className: "bg-chart-3/10 text-chart-3 border-chart-3/20" },
  breached: { label: "Breached", className: "bg-chart-4/10 text-chart-4 border-chart-4/20" },
};

interface StatusBadgeProps {
  status: TicketStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <Badge variant="outline" className={cn(config.className, className)} data-testid={`badge-status-${status}`}>
      {config.label}
    </Badge>
  );
}

interface PriorityBadgeProps {
  priority: TicketPriority;
  className?: string;
}

export function PriorityBadge({ priority, className }: PriorityBadgeProps) {
  const config = priorityConfig[priority];
  return (
    <Badge variant="outline" className={cn(config.className, className)} data-testid={`badge-priority-${priority}`}>
      {config.label}
    </Badge>
  );
}

interface SlaBadgeProps {
  status: SlaStatus;
  className?: string;
}

export function SlaBadge({ status, className }: SlaBadgeProps) {
  const config = slaConfig[status];
  return (
    <Badge variant="outline" className={cn(config.className, className)} data-testid={`badge-sla-${status}`}>
      {config.label}
    </Badge>
  );
}

const categoryLabels: Record<string, string> = {
  technical: "Technical",
  billing: "Billing",
  general: "General",
  feature_request: "Feature Request",
  bug_report: "Bug Report",
};

interface CategoryBadgeProps {
  category: string;
  className?: string;
}

export function CategoryBadge({ category, className }: CategoryBadgeProps) {
  return (
    <Badge variant="secondary" className={className} data-testid={`badge-category-${category}`}>
      {categoryLabels[category] || category}
    </Badge>
  );
}
