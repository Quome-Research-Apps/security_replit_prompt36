import { useQuery } from "@tanstack/react-query";
import { BarChart3, Clock, CheckCircle, AlertTriangle, TrendingUp, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { StatsCard } from "@/components/stats-card";
import type { TicketWithDetails, AgentMetrics } from "@shared/schema";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export function MetricsPage() {
  const { data: tickets = [], isLoading: ticketsLoading } = useQuery<TicketWithDetails[]>({
    queryKey: ["/api/tickets/all"],
  });

  const { data: agents = [] } = useQuery<AgentMetrics[]>({
    queryKey: ["/api/agents/metrics"],
  });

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

  const openTickets = tickets.filter(t => t.status === "open");
  const inProgressTickets = tickets.filter(t => t.status === "in_progress");
  const resolvedTickets = tickets.filter(t => t.status === "resolved" || t.status === "closed");
  const breachedTickets = tickets.filter(t => t.slaStatus === "breached");

  const avgResponseTime = agents.reduce((sum, a) => sum + (a.avgResponseTime || 0), 0) / Math.max(agents.length, 1);
  const avgResolutionTime = agents.reduce((sum, a) => sum + (a.avgResolutionTime || 0), 0) / Math.max(agents.length, 1);

  const statusData = [
    { name: "Open", value: openTickets.length, color: "hsl(var(--chart-1))" },
    { name: "In Progress", value: inProgressTickets.length, color: "hsl(var(--chart-3))" },
    { name: "Resolved", value: resolvedTickets.length, color: "hsl(var(--chart-2))" },
  ];

  const categoryData = [
    { category: "Technical", count: tickets.filter(t => t.category === "technical").length },
    { category: "Billing", count: tickets.filter(t => t.category === "billing").length },
    { category: "General", count: tickets.filter(t => t.category === "general").length },
    { category: "Feature", count: tickets.filter(t => t.category === "feature_request").length },
    { category: "Bug", count: tickets.filter(t => t.category === "bug_report").length },
  ];

  const priorityData = [
    { name: "Low", value: tickets.filter(t => t.priority === "low").length, color: "hsl(var(--muted))" },
    { name: "Medium", value: tickets.filter(t => t.priority === "medium").length, color: "hsl(var(--chart-1))" },
    { name: "High", value: tickets.filter(t => t.priority === "high").length, color: "hsl(var(--chart-3))" },
    { name: "Urgent", value: tickets.filter(t => t.priority === "urgent").length, color: "hsl(var(--chart-4))" },
  ];

  const agentPerformanceData = agents.slice(0, 5).map(a => ({
    name: a.name.split(" ")[0],
    resolved: a.ticketsResolved,
    active: a.ticketsAssigned,
  }));

  const slaComplianceRate = tickets.length > 0 
    ? Math.round(((tickets.length - breachedTickets.length) / tickets.length) * 100)
    : 100;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Performance Metrics</h1>
        <p className="text-muted-foreground">Analyze team performance and ticket trends</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatsCard
          title="Total Tickets"
          value={tickets.length}
          icon={BarChart3}
          description={`${resolvedTickets.length} resolved`}
        />
        <StatsCard
          title="Avg Response Time"
          value={avgResponseTime > 0 ? `${Math.round(avgResponseTime)}m` : "N/A"}
          icon={Clock}
          description="First response"
        />
        <StatsCard
          title="Avg Resolution Time"
          value={avgResolutionTime > 0 ? `${Math.round(avgResolutionTime / 60)}h` : "N/A"}
          icon={CheckCircle}
          description="Time to close"
        />
        <StatsCard
          title="SLA Compliance"
          value={`${slaComplianceRate}%`}
          icon={TrendingUp}
          description={`${breachedTickets.length} breached`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ticket Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tickets by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="category" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Priority Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Agent Performance</CardTitle>
          </CardHeader>
          <CardContent>
            {agents.length === 0 ? (
              <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No agent data available</p>
                </div>
              </div>
            ) : (
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={agentPerformanceData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Bar dataKey="resolved" fill="hsl(var(--chart-2))" name="Resolved" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="active" fill="hsl(var(--chart-1))" name="Active" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">SLA Performance by Priority</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {["urgent", "high", "medium", "low"].map((priority) => {
              const priorityTickets = tickets.filter(t => t.priority === priority);
              const breached = priorityTickets.filter(t => t.slaStatus === "breached").length;
              const compliance = priorityTickets.length > 0 
                ? ((priorityTickets.length - breached) / priorityTickets.length) * 100
                : 100;
              
              return (
                <div key={priority} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize font-medium">{priority}</span>
                    <span className="text-muted-foreground">
                      {Math.round(compliance)}% compliance ({priorityTickets.length} tickets)
                    </span>
                  </div>
                  <Progress value={compliance} className="h-2" />
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
