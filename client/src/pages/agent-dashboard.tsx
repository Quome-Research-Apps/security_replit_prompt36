import { useQuery } from "@tanstack/react-query";
import { Inbox, CheckCircle, Clock, AlertTriangle, Ticket } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TicketCard } from "@/components/ticket-card";
import { StatsCard } from "@/components/stats-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { TicketWithDetails, UserProfile } from "@shared/schema";

export function AgentDashboard() {
  const { data: tickets = [], isLoading: ticketsLoading } = useQuery<TicketWithDetails[]>({
    queryKey: ["/api/tickets/assigned"],
  });

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: unassignedTickets = [] } = useQuery<TicketWithDetails[]>({
    queryKey: ["/api/tickets/unassigned"],
  });

  const openTickets = tickets.filter(t => t.status === "open" || t.status === "in_progress");
  const pendingTickets = tickets.filter(t => t.status === "pending");
  const resolvedTickets = tickets.filter(t => t.status === "resolved");
  const breachedTickets = tickets.filter(t => t.slaStatus === "breached");
  const warningTickets = tickets.filter(t => t.slaStatus === "warning");

  if (ticketsLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Agent Dashboard</h1>
        <p className="text-muted-foreground">Manage your assigned tickets and queue</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatsCard
          title="My Queue"
          value={openTickets.length + pendingTickets.length}
          icon={Inbox}
          description="Active tickets assigned to you"
        />
        <StatsCard
          title="Resolved Today"
          value={profile?.ticketsResolved || 0}
          icon={CheckCircle}
          description="Total resolved tickets"
        />
        <StatsCard
          title="Avg Response"
          value={profile?.avgResponseTime ? `${Math.round(profile.avgResponseTime / 60)}m` : "N/A"}
          icon={Clock}
          description="Average first response time"
        />
        <StatsCard
          title="SLA Breached"
          value={breachedTickets.length}
          icon={AlertTriangle}
          description={`${warningTickets.length} at risk`}
          className={breachedTickets.length > 0 ? "border-chart-4/50" : ""}
        />
      </div>

      <Tabs defaultValue="queue" className="space-y-4">
        <TabsList>
          <TabsTrigger value="queue" data-testid="tab-queue">
            My Queue ({openTickets.length + pendingTickets.length})
          </TabsTrigger>
          <TabsTrigger value="unassigned" data-testid="tab-unassigned">
            Unassigned ({unassignedTickets.length})
          </TabsTrigger>
          <TabsTrigger value="resolved" data-testid="tab-resolved">
            Resolved ({resolvedTickets.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="queue" className="space-y-3">
          {[...openTickets, ...pendingTickets].length === 0 ? (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <Inbox className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-medium mb-1">Queue is empty</h3>
              <p className="text-sm text-muted-foreground">
                No tickets currently assigned to you
              </p>
            </div>
          ) : (
            [...openTickets, ...pendingTickets].map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} showCustomer />
            ))
          )}
        </TabsContent>

        <TabsContent value="unassigned" className="space-y-3">
          {unassignedTickets.length === 0 ? (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <Ticket className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-medium mb-1">All tickets assigned</h3>
              <p className="text-sm text-muted-foreground">
                No unassigned tickets in the queue
              </p>
            </div>
          ) : (
            unassignedTickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} showCustomer />
            ))
          )}
        </TabsContent>

        <TabsContent value="resolved" className="space-y-3">
          {resolvedTickets.length === 0 ? (
            <div className="text-center py-12 bg-muted/30 rounded-lg">
              <CheckCircle className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-medium mb-1">No resolved tickets</h3>
              <p className="text-sm text-muted-foreground">
                Tickets you resolve will appear here
              </p>
            </div>
          ) : (
            resolvedTickets.map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} showCustomer />
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
