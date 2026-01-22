import { useQuery } from "@tanstack/react-query";
import { Plus, Ticket, Clock, CheckCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TicketCard } from "@/components/ticket-card";
import { StatsCard } from "@/components/stats-card";
import type { TicketWithDetails } from "@shared/schema";
import { Link } from "wouter";

export function CustomerDashboard() {
  const { data: tickets = [], isLoading } = useQuery<TicketWithDetails[]>({
    queryKey: ["/api/tickets"],
  });

  const openTickets = tickets.filter(t => t.status === "open" || t.status === "in_progress" || t.status === "pending");
  const resolvedTickets = tickets.filter(t => t.status === "resolved" || t.status === "closed");
  const urgentTickets = tickets.filter(t => t.priority === "urgent" || t.priority === "high");

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Tickets</h1>
          <p className="text-muted-foreground">View and manage your support requests</p>
        </div>
        <Link href="/tickets/new">
          <Button data-testid="button-new-ticket">
            <Plus className="w-4 h-4 mr-2" />
            New Ticket
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <StatsCard
          title="Open Tickets"
          value={openTickets.length}
          icon={Ticket}
          description="Awaiting response or in progress"
        />
        <StatsCard
          title="Resolved"
          value={resolvedTickets.length}
          icon={CheckCircle}
          description="Successfully closed tickets"
        />
        <StatsCard
          title="High Priority"
          value={urgentTickets.filter(t => t.status !== "resolved" && t.status !== "closed").length}
          icon={AlertCircle}
          description="Urgent issues open"
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Recent Tickets</h2>
        {tickets.length === 0 ? (
          <div className="text-center py-12 bg-muted/30 rounded-lg">
            <Ticket className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="font-medium mb-1">No tickets yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Create your first support ticket to get help
            </p>
            <Link href="/tickets/new">
              <Button>
                <Plus className="w-4 h-4 mr-2" />
                Create Ticket
              </Button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {tickets.slice(0, 10).map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} showAgent />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
