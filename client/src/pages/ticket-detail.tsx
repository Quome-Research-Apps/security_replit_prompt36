import { useState } from "react";
import { useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { formatDistanceToNow, format } from "date-fns";
import { ArrowLeft, Send, Clock, User, MessageSquare, AlertTriangle, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge, PriorityBadge, SlaBadge, CategoryBadge } from "@/components/status-badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { TicketWithDetails, TicketResponse, UserProfile, AgentMetrics } from "@shared/schema";
import { Link } from "wouter";

export function TicketDetailPage() {
  const [, params] = useRoute("/tickets/:id");
  const ticketId = params?.id;
  const { toast } = useToast();
  const { user } = useAuth();
  const [replyText, setReplyText] = useState("");

  const { data: ticket, isLoading } = useQuery<TicketWithDetails>({
    queryKey: ["/api/tickets", ticketId],
    enabled: !!ticketId,
  });

  const { data: responses = [] } = useQuery<TicketResponse[]>({
    queryKey: ["/api/tickets", ticketId, "responses"],
    enabled: !!ticketId,
  });

  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const { data: agents = [] } = useQuery<AgentMetrics[]>({
    queryKey: ["/api/agents/metrics"],
    enabled: profile?.role === "supervisor",
  });

  const addResponseMutation = useMutation({
    mutationFn: async (message: string) => {
      return apiRequest("POST", `/api/tickets/${ticketId}/responses`, { message });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId, "responses"] });
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId] });
      setReplyText("");
      toast({ title: "Response sent" });
    },
    onError: () => {
      toast({ title: "Failed to send response", variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: string) => {
      return apiRequest("PATCH", `/api/tickets/${ticketId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
      toast({ title: "Status updated" });
    },
  });

  const assignAgentMutation = useMutation({
    mutationFn: async (agentId: string) => {
      return apiRequest("PATCH", `/api/tickets/${ticketId}/assign`, { agentId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
      toast({ title: "Agent assigned" });
    },
  });

  const claimTicketMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/tickets/${ticketId}/claim`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/tickets", ticketId] });
      queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
      toast({ title: "Ticket claimed" });
    },
  });

  const getInitials = (name?: string | null) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-64" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-lg font-medium">Ticket not found</h2>
        <Link href="/">
          <Button variant="link">Go back</Button>
        </Link>
      </div>
    );
  }

  const isAgent = profile?.role === "agent";
  const isSupervisor = profile?.role === "supervisor";
  const canRespond = isAgent || isSupervisor;
  const canChangeStatus = isAgent || isSupervisor;
  const canAssign = isSupervisor;
  const canClaim = isAgent && !ticket.assignedAgentId;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-mono text-muted-foreground">
                #{ticket.ticketNumber}
              </span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              {ticket.slaStatus && <SlaBadge status={ticket.slaStatus} />}
            </div>
            <h1 className="text-xl font-bold" data-testid="ticket-subject">{ticket.subject}</h1>
          </div>
        </div>
        {canClaim && (
          <Button onClick={() => claimTicketMutation.mutate()} data-testid="button-claim-ticket">
            Claim Ticket
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-3">
                <Avatar>
                  <AvatarFallback>{getInitials(ticket.customerName)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{ticket.customerName || "Customer"}</p>
                  <p className="text-sm text-muted-foreground">
                    {ticket.createdAt && formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap" data-testid="ticket-description">{ticket.description}</p>
            </CardContent>
          </Card>

          {responses.length > 0 && (
            <div className="space-y-4">
              <h3 className="font-medium flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Responses ({responses.length})
              </h3>
              {responses.map((response) => (
                <Card key={response.id} className={response.isInternal ? "border-chart-3/30 bg-chart-3/5" : ""}>
                  <CardContent className="pt-4">
                    <div className="flex items-start gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="text-xs">
                          {getInitials(response.userId)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">Support Agent</span>
                          {response.isInternal && (
                            <span className="text-xs bg-chart-3/20 text-chart-3 px-1.5 py-0.5 rounded">
                              Internal
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {response.createdAt && formatDistanceToNow(new Date(response.createdAt), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{response.message}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {(canRespond || profile?.role === "customer") && ticket.status !== "closed" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Add Response</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <Textarea
                    placeholder="Type your response..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="min-h-[100px] resize-none"
                    data-testid="input-response"
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      onClick={() => addResponseMutation.mutate(replyText)}
                      disabled={!replyText.trim() || addResponseMutation.isPending}
                      data-testid="button-send-response"
                    >
                      <Send className="w-4 h-4 mr-2" />
                      Send Response
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ticket Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Category</p>
                <CategoryBadge category={ticket.category} />
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground mb-1">Created</p>
                <p className="text-sm">
                  {ticket.createdAt && format(new Date(ticket.createdAt), "PPp")}
                </p>
              </div>
              {ticket.slaDeadline && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3" /> SLA Deadline
                    </p>
                    <p className="text-sm">
                      {format(new Date(ticket.slaDeadline), "PPp")}
                    </p>
                  </div>
                </>
              )}
              {ticket.assignedAgentId && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Assigned To</p>
                    <p className="text-sm">{ticket.agentName || "Agent"}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {canChangeStatus && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Update Status</p>
                  <Select
                    value={ticket.status}
                    onValueChange={(value) => updateStatusMutation.mutate(value)}
                  >
                    <SelectTrigger data-testid="select-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {canAssign && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Assign Agent</p>
                    <Select
                      value={ticket.assignedAgentId || ""}
                      onValueChange={(value) => assignAgentMutation.mutate(value)}
                    >
                      <SelectTrigger data-testid="select-agent">
                        <SelectValue placeholder="Select agent" />
                      </SelectTrigger>
                      <SelectContent>
                        {agents.map((agent) => (
                          <SelectItem key={agent.id} value={agent.id}>
                            {agent.name} ({agent.ticketsAssigned} active)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => updateStatusMutation.mutate("resolved")}
                    disabled={ticket.status === "resolved" || ticket.status === "closed"}
                    data-testid="button-resolve"
                  >
                    <Check className="w-4 h-4 mr-2" />
                    Resolve
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => updateStatusMutation.mutate("closed")}
                    disabled={ticket.status === "closed"}
                    data-testid="button-close"
                  >
                    <X className="w-4 h-4 mr-2" />
                    Close
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
