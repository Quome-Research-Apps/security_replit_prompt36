import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { StatusBadge, PriorityBadge, SlaBadge, CategoryBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Clock, MessageSquare, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { TicketWithDetails } from "@shared/schema";
import { Link } from "wouter";

interface TicketCardProps {
  ticket: TicketWithDetails;
  showCustomer?: boolean;
  showAgent?: boolean;
}

export function TicketCard({ ticket, showCustomer = false, showAgent = false }: TicketCardProps) {
  const getInitials = (name?: string) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <Link href={`/tickets/${ticket.id}`}>
      <Card 
        className="hover-elevate cursor-pointer transition-all duration-200"
        data-testid={`ticket-card-${ticket.id}`}
      >
        <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0 pb-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-mono text-muted-foreground">
                #{ticket.ticketNumber}
              </span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <h3 className="font-medium truncate" data-testid={`ticket-subject-${ticket.id}`}>
              {ticket.subject}
            </h3>
          </div>
          {ticket.slaStatus && <SlaBadge status={ticket.slaStatus} />}
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {ticket.description}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <CategoryBadge category={ticket.category} />
            {showCustomer && ticket.customerName && (
              <div className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                <span>{ticket.customerName}</span>
              </div>
            )}
            {showAgent && ticket.agentName && (
              <div className="flex items-center gap-1.5">
                <Avatar className="w-5 h-5">
                  <AvatarFallback className="text-[10px]">{getInitials(ticket.agentName)}</AvatarFallback>
                </Avatar>
                <span>{ticket.agentName}</span>
              </div>
            )}
            {ticket.responses && ticket.responses.length > 0 && (
              <div className="flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{ticket.responses.length}</span>
              </div>
            )}
            {ticket.createdAt && (
              <div className="flex items-center gap-1.5 ml-auto">
                <Clock className="w-3.5 h-3.5" />
                <span>{formatDistanceToNow(new Date(ticket.createdAt), { addSuffix: true })}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
