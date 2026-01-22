import { useQuery, useMutation } from "@tanstack/react-query";
import { Users, Clock, CheckCircle, Inbox, ToggleLeft, ToggleRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { AgentMetrics } from "@shared/schema";

export function AgentsPage() {
  const { toast } = useToast();
  
  const { data: agents = [], isLoading } = useQuery<AgentMetrics[]>({
    queryKey: ["/api/agents/metrics"],
  });

  const toggleAvailabilityMutation = useMutation({
    mutationFn: async ({ agentId, isAvailable }: { agentId: string; isAvailable: boolean }) => {
      return apiRequest("PATCH", `/api/agents/${agentId}/availability`, { isAvailable });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agents/metrics"] });
      toast({ title: "Availability updated" });
    },
  });

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const formatTime = (minutes: number | null) => {
    if (!minutes) return "N/A";
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  const availableAgents = agents.filter(a => a.isAvailable);
  const totalAssigned = agents.reduce((sum, a) => sum + a.ticketsAssigned, 0);
  const totalResolved = agents.reduce((sum, a) => sum + a.ticketsResolved, 0);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Agent Management</h1>
        <p className="text-muted-foreground">Monitor and manage your support team</p>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{agents.length}</p>
                <p className="text-sm text-muted-foreground">Total Agents</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-chart-2/10 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-chart-2" />
              </div>
              <div>
                <p className="text-2xl font-bold">{availableAgents.length}</p>
                <p className="text-sm text-muted-foreground">Available</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-chart-3/10 flex items-center justify-center">
                <Inbox className="w-5 h-5 text-chart-3" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalAssigned}</p>
                <p className="text-sm text-muted-foreground">Active Tickets</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-chart-5/10 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-chart-5" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalResolved}</p>
                <p className="text-sm text-muted-foreground">Total Resolved</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {agents.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="font-medium mb-1">No agents registered</h3>
              <p className="text-sm text-muted-foreground">
                Agents will appear here once they sign up
              </p>
            </CardContent>
          </Card>
        ) : (
          agents.map((agent) => (
            <Card key={agent.id} data-testid={`agent-card-${agent.id}`}>
              <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback>{getInitials(agent.name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-medium">{agent.name}</h3>
                    <Badge 
                      variant={agent.isAvailable ? "default" : "secondary"}
                      className="mt-1"
                    >
                      {agent.isAvailable ? "Available" : "Unavailable"}
                    </Badge>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => toggleAvailabilityMutation.mutate({
                    agentId: agent.id,
                    isAvailable: !agent.isAvailable,
                  })}
                  data-testid={`toggle-availability-${agent.id}`}
                >
                  {agent.isAvailable ? (
                    <ToggleRight className="w-5 h-5 text-chart-2" />
                  ) : (
                    <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                  )}
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Active Tickets</p>
                    <p className="font-medium text-lg">{agent.ticketsAssigned}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Resolved</p>
                    <p className="font-medium text-lg">{agent.ticketsResolved}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Avg Response
                    </span>
                    <span>{formatTime(agent.avgResponseTime)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <CheckCircle className="w-3 h-3" /> Avg Resolution
                    </span>
                    <span>{formatTime(agent.avgResolutionTime)}</span>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-muted-foreground">Resolution Rate</span>
                    <span>{Math.round((agent.ticketsResolved / Math.max(agent.ticketsAssigned + agent.ticketsResolved, 1)) * 100)}%</span>
                  </div>
                  <Progress 
                    value={(agent.ticketsResolved / Math.max(agent.ticketsAssigned + agent.ticketsResolved, 1)) * 100}
                    className="h-2"
                  />
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
