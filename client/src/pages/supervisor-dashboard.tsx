import { useQuery } from "@tanstack/react-query";
import { Ticket, Users, Clock, AlertTriangle, CheckCircle, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TicketCard } from "@/components/ticket-card";
import { StatsCard } from "@/components/stats-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { TicketWithDetails, AgentMetrics } from "@shared/schema";
import { Link } from "wouter";

export function SupervisorDashboard() {
  const { data: tickets = [], isLoading: ticketsLoading } = useQuery<TicketWithDetails[]>({
    queryKey: ["/api/tickets/all"],
  });

  const { data: agents = [] } = useQuery<AgentMetrics[]>({
    queryKey: ["/api/agents/metrics"],
  });

  const openTickets = tickets.filter(t => t.status === "open");
  const inProgressTickets = tickets.filter(t => t.status === "in_progress");
  const resolvedToday = tickets.filter(t => {
    if (!t.resolvedAt) return false;
    const today = new Date();
    const resolved = new Date(t.resolvedAt);
    return resolved.toDateString() === today.toDateString();
  });
  const breachedTickets = tickets.filter(t => t.slaStatus === "breached");
  const warningTickets = tickets.filter(t => t.slaStatus === "warning");
  const unassignedTickets = tickets.filter(t => !t.assignedAgentId && t.status === "open");

  const availableAgents = agents.filter(a => a.isAvailable);
  const totalAssigned = agents.reduce((sum, a) => sum + a.ticketsAssigned, 0);

  if (ticketsLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Supervisor Dashboard</h1>
        <p className="text-muted-foreground">Monitor team performance and ticket status</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Open Tickets"
          value={openTickets.length}
          icon={Ticket}
          description={`${unassignedTickets.length} unassigned`}
        />
        <StatsCard
          title="In Progress"
          value={inProgressTickets.length}
          icon={Clock}
          description="Currently being worked on"
        />
        <StatsCard
          title="Resolved Today"
          value={resolvedToday.length}
          icon={CheckCircle}
          description="Tickets closed today"
        />
        <StatsCard
          title="SLA Status"
          value={breachedTickets.length}
          icon={AlertTriangle}
          description={`${warningTickets.length} at risk`}
          className={breachedTickets.length > 0 ? "border-chart-4/50" : ""}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
            <CardTitle className="text-base font-medium">Agent Performance</CardTitle>
            <Link href="/agents" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {agents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No agents registered yet</p>
              </div>
            ) : (
              agents.slice(0, 5).map((agent) => (
                <div key={agent.id} className="flex items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium truncate">{agent.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {agent.ticketsAssigned} active
                      </span>
                    </div>
                    <Progress 
                      value={Math.min((agent.ticketsResolved / Math.max(agent.ticketsAssigned + agent.ticketsResolved, 1)) * 100, 100)} 
                      className="h-2"
                    />
                  </div>
                  <div className={`w-2 h-2 rounded-full ${agent.isAvailable ? "bg-chart-2" : "bg-muted"}`} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
            <CardTitle className="text-base font-medium">Recent SLA Alerts</CardTitle>
            <Link href="/tickets" className="text-sm text-primary hover:underline">
              View all tickets
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {[...breachedTickets, ...warningTickets].length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <TrendingUp className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">All tickets on track</p>
              </div>
            ) : (
              [...breachedTickets, ...warningTickets].slice(0, 4).map((ticket) => (
                <TicketCard key={ticket.id} ticket={ticket} showAgent showCustomer />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base font-medium">Unassigned Tickets</CardTitle>
          <span className="text-sm text-muted-foreground">{unassignedTickets.length} tickets</span>
        </CardHeader>
        <CardContent className="space-y-3">
          {unassignedTickets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">All tickets are assigned</p>
            </div>
          ) : (
            unassignedTickets.slice(0, 5).map((ticket) => (
              <TicketCard key={ticket.id} ticket={ticket} showCustomer />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
