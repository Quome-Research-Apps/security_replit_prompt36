import { useEffect, useRef, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

type WebSocketMessage = {
  type: string;
  [key: string]: any;
};

export function useWebSocket(isAuthenticated: boolean) {
  const ws = useRef<WebSocket | null>(null);
  const queryClient = useQueryClient();
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (!isAuthenticated) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    ws.current = new WebSocket(wsUrl);

    ws.current.onopen = () => {
      console.log("WebSocket connected");
    };

    ws.current.onmessage = (event) => {
      try {
        const data: WebSocketMessage = JSON.parse(event.data);

        switch (data.type) {
          case "ticket_created":
          case "ticket_updated":
          case "ticket_assigned":
            queryClient.invalidateQueries({ queryKey: ["/api/tickets"] });
            if (data.ticket?.id) {
              queryClient.invalidateQueries({ queryKey: ["/api/tickets", data.ticket.id] });
            }
            break;

          case "new_response":
            if (data.ticketId) {
              queryClient.invalidateQueries({ queryKey: ["/api/tickets", data.ticketId, "responses"] });
            }
            queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
            break;

          case "notification":
            queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
            break;

          default:
            console.log("Unknown WebSocket message type:", data.type);
        }
      } catch (error) {
        console.error("Failed to parse WebSocket message:", error);
      }
    };

    ws.current.onclose = () => {
      console.log("WebSocket disconnected");
      reconnectTimeoutRef.current = setTimeout(connect, 5000);
    };

    ws.current.onerror = (error) => {
      console.error("WebSocket error:", error);
      ws.current?.close();
    };
  }, [isAuthenticated, queryClient]);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      ws.current?.close();
    };
  }, [connect]);

  return ws.current;
}
