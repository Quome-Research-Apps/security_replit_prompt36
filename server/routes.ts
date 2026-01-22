import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated, getSession } from "./replit_integrations/auth";
import { z } from "zod";
import type { UserProfile } from "@shared/schema";
import cookie from "cookie";
import signature from "cookie-signature";

const clients = new Map<string, Set<WebSocket>>();

function broadcast(userId: string, message: any) {
  const userClients = clients.get(userId);
  if (userClients) {
    const data = JSON.stringify(message);
    userClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }
}

function broadcastAll(message: any) {
  const data = JSON.stringify(message);
  clients.forEach((userClients) => {
    userClients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  });
}

async function ensureProfile(userId: string): Promise<UserProfile> {
  let profile = await storage.getProfile(userId);
  if (!profile) {
    profile = await storage.createProfile({ userId, role: "customer" });
  }
  return profile;
}

async function parseSessionFromCookie(cookieHeader: string | undefined): Promise<any> {
  if (!cookieHeader) return null;
  
  try {
    const cookies = cookie.parse(cookieHeader);
    let sessionId = cookies["connect.sid"];
    
    if (!sessionId) return null;
    
    if (!sessionId.startsWith("s:")) {
      return null;
    }
    
    const secret = process.env.SESSION_SECRET!;
    const unsigned = signature.unsign(sessionId.slice(2), secret);
    if (!unsigned) return null;
    sessionId = unsigned;
    
    const { Pool } = await import("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    
    try {
      const result = await pool.query(
        "SELECT sess, expire FROM sessions WHERE sid = $1 AND expire > NOW()", 
        [sessionId]
      );
      if (result.rows.length > 0) {
        const sess = result.rows[0].sess;
        
        if (sess?.passport?.user?.expires_at) {
          const now = Math.floor(Date.now() / 1000);
          if (now > sess.passport.user.expires_at) {
            return null;
          }
        }
        
        return sess;
      }
    } finally {
      await pool.end();
    }
  } catch (error) {
    console.error("Error parsing session from cookie:", error);
  }
  
  return null;
}

function isValidOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin || !host) return false;
  
  try {
    const originUrl = new URL(origin);
    return originUrl.host === host;
  } catch {
    return false;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  
  wss.on("connection", async (ws, req) => {
    try {
      if (!isValidOrigin(req.headers.origin, req.headers.host)) {
        ws.close(4403, "Invalid origin");
        return;
      }
      
      const session = await parseSessionFromCookie(req.headers.cookie);
      
      if (!session?.passport?.user?.claims?.sub) {
        ws.close(4401, "Unauthorized");
        return;
      }
      
      const userId = session.passport.user.claims.sub;
      
      if (!clients.has(userId)) {
        clients.set(userId, new Set());
      }
      clients.get(userId)!.add(ws);
      
      ws.on("close", () => {
        clients.get(userId)?.delete(ws);
        if (clients.get(userId)?.size === 0) {
          clients.delete(userId);
        }
      });
    } catch (error) {
      console.error("WebSocket authentication error:", error);
      ws.close(4500, "Server error");
    }
  });

  app.get("/api/profile", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      res.json(profile);
    } catch (error) {
      console.error("Error fetching profile:", error);
      res.status(500).json({ message: "Failed to fetch profile" });
    }
  });

  app.patch("/api/profile/role", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const requestingProfile = await ensureProfile(userId);
      const { role, targetUserId } = req.body;
      
      if (!["customer", "agent", "supervisor"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }
      
      if (targetUserId && targetUserId !== userId) {
        if (requestingProfile.role !== "supervisor") {
          return res.status(403).json({ message: "Only supervisors can change other users' roles" });
        }
      }
      
      const userIdToUpdate = targetUserId || userId;
      
      if (role === "supervisor" && requestingProfile.role !== "supervisor") {
        return res.status(403).json({ message: "Cannot self-promote to supervisor" });
      }
      
      let profile = await storage.getProfile(userIdToUpdate);
      if (!profile) {
        profile = await storage.createProfile({ userId: userIdToUpdate, role });
      } else {
        profile = await storage.updateProfile(userIdToUpdate, { role });
      }
      
      res.json(profile);
    } catch (error) {
      console.error("Error updating role:", error);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.get("/api/tickets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const tickets = await storage.getTicketsByCustomer(userId);
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.get("/api/tickets/all", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "agent" && profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const tickets = await storage.getAllTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching all tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.get("/api/tickets/assigned", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "agent" && profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const tickets = await storage.getTicketsByAgent(userId);
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching assigned tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.get("/api/tickets/unassigned", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "agent" && profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const tickets = await storage.getUnassignedTickets();
      res.json(tickets);
    } catch (error) {
      console.error("Error fetching unassigned tickets:", error);
      res.status(500).json({ message: "Failed to fetch tickets" });
    }
  });

  app.get("/api/tickets/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      const ticket = await storage.getTicket(req.params.id);
      
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      const isOwner = ticket.customerId === userId;
      const isAssignedAgent = ticket.assignedAgentId === userId;
      const isStaff = profile.role === "agent" || profile.role === "supervisor";
      
      if (!isOwner && !isAssignedAgent && !isStaff) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      res.json(ticket);
    } catch (error) {
      console.error("Error fetching ticket:", error);
      res.status(500).json({ message: "Failed to fetch ticket" });
    }
  });

  const createTicketSchema = z.object({
    subject: z.string().min(5),
    description: z.string().min(20),
    category: z.enum(["technical", "billing", "general", "feature_request", "bug_report"]),
    priority: z.enum(["low", "medium", "high", "urgent"]),
  });

  app.post("/api/tickets", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const data = createTicketSchema.parse(req.body);
      
      const ticket = await storage.createTicket({
        ...data,
        customerId: userId,
        status: "open",
      });
      
      const profiles = await storage.getAgentsMetrics();
      for (const agent of profiles) {
        await storage.createNotification({
          userId: agent.id,
          ticketId: ticket.id,
          type: "new_ticket",
          title: "New Ticket Created",
          message: `Ticket #${ticket.ticketNumber}: ${ticket.subject}`,
        });
        broadcast(agent.id, { type: "new_ticket", ticket });
      }
      
      res.status(201).json(ticket);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid ticket data", errors: error.errors });
      }
      console.error("Error creating ticket:", error);
      res.status(500).json({ message: "Failed to create ticket" });
    }
  });

  app.patch("/api/tickets/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "agent" && profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const existingTicket = await storage.getTicket(req.params.id);
      if (!existingTicket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      const { status } = req.body;
      const updates: any = { status };
      
      if (status === "resolved") {
        updates.resolvedAt = new Date();
        
        if (existingTicket.assignedAgentId) {
          const agentProfile = await storage.getProfile(existingTicket.assignedAgentId);
          if (agentProfile) {
            const ticketsResolved = (agentProfile.ticketsResolved || 0) + 1;
            const ticketsAssigned = Math.max((agentProfile.ticketsAssigned || 0) - 1, 0);
            
            let avgResolutionTime = agentProfile.avgResolutionTime;
            if (existingTicket.createdAt) {
              const resolutionMinutes = Math.round((Date.now() - new Date(existingTicket.createdAt).getTime()) / 60000);
              if (avgResolutionTime) {
                avgResolutionTime = Math.round((avgResolutionTime + resolutionMinutes) / 2);
              } else {
                avgResolutionTime = resolutionMinutes;
              }
            }
            
            await storage.updateProfile(existingTicket.assignedAgentId, {
              ticketsResolved,
              ticketsAssigned,
              avgResolutionTime,
            });
          }
        }
      } else if (status === "closed") {
        updates.closedAt = new Date();
      }
      
      const ticket = await storage.updateTicket(req.params.id, updates);
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      await storage.createNotification({
        userId: ticket.customerId,
        ticketId: ticket.id,
        type: "status_update",
        title: "Ticket Status Updated",
        message: `Your ticket #${ticket.ticketNumber} status changed to ${status}`,
      });
      broadcast(ticket.customerId, { type: "ticket_updated", ticket });
      
      res.json(ticket);
    } catch (error) {
      console.error("Error updating ticket:", error);
      res.status(500).json({ message: "Failed to update ticket" });
    }
  });

  app.patch("/api/tickets/:id/assign", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "supervisor") {
        return res.status(403).json({ message: "Only supervisors can assign tickets" });
      }
      
      const { agentId } = req.body;
      const ticket = await storage.updateTicket(req.params.id, { 
        assignedAgentId: agentId,
        status: "in_progress",
      });
      
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      await storage.createNotification({
        userId: agentId,
        ticketId: ticket.id,
        type: "ticket_assigned",
        title: "Ticket Assigned",
        message: `You've been assigned ticket #${ticket.ticketNumber}`,
      });
      broadcast(agentId, { type: "ticket_assigned", ticket });
      
      res.json(ticket);
    } catch (error) {
      console.error("Error assigning ticket:", error);
      res.status(500).json({ message: "Failed to assign ticket" });
    }
  });

  app.post("/api/tickets/:id/claim", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "agent" && profile.role !== "supervisor") {
        return res.status(403).json({ message: "Only agents can claim tickets" });
      }
      
      const existingTicket = await storage.getTicket(req.params.id);
      if (!existingTicket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      if (existingTicket.assignedAgentId) {
        return res.status(400).json({ message: "Ticket already assigned" });
      }
      
      const ticket = await storage.updateTicket(req.params.id, { 
        assignedAgentId: userId,
        status: "in_progress",
      });
      
      await storage.updateProfile(userId, {
        ticketsAssigned: (profile.ticketsAssigned || 0) + 1,
      });
      
      res.json(ticket);
    } catch (error) {
      console.error("Error claiming ticket:", error);
      res.status(500).json({ message: "Failed to claim ticket" });
    }
  });

  app.get("/api/tickets/:id/responses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      const ticket = await storage.getTicket(req.params.id);
      
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      const isOwner = ticket.customerId === userId;
      const isAssignedAgent = ticket.assignedAgentId === userId;
      const isStaff = profile.role === "agent" || profile.role === "supervisor";
      
      if (!isOwner && !isAssignedAgent && !isStaff) {
        return res.status(403).json({ message: "Access denied" });
      }
      
      let responses = await storage.getTicketResponses(req.params.id);
      
      if (!isStaff) {
        responses = responses.filter(r => !r.isInternal);
      }
      
      res.json(responses);
    } catch (error) {
      console.error("Error fetching responses:", error);
      res.status(500).json({ message: "Failed to fetch responses" });
    }
  });

  app.post("/api/tickets/:id/responses", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { message, isInternal } = req.body;
      
      if (!message || message.trim().length === 0) {
        return res.status(400).json({ message: "Message is required" });
      }
      
      const ticket = await storage.getTicket(req.params.id);
      if (!ticket) {
        return res.status(404).json({ message: "Ticket not found" });
      }
      
      const response = await storage.createTicketResponse({
        ticketId: req.params.id,
        userId,
        message,
        isInternal: isInternal || false,
      });
      
      if (!ticket.firstResponseAt && userId !== ticket.customerId) {
        await storage.updateTicket(req.params.id, { firstResponseAt: new Date() });
        
        const profile = await ensureProfile(userId);
        if ((profile.role === "agent" || profile.role === "supervisor") && ticket.createdAt) {
          const responseMinutes = Math.round((Date.now() - new Date(ticket.createdAt).getTime()) / 60000);
          let avgResponseTime = profile.avgResponseTime;
          if (avgResponseTime) {
            avgResponseTime = Math.round((avgResponseTime + responseMinutes) / 2);
          } else {
            avgResponseTime = responseMinutes;
          }
          await storage.updateProfile(userId, { avgResponseTime });
        }
      }
      
      const notifyUserId = userId === ticket.customerId ? ticket.assignedAgentId : ticket.customerId;
      if (notifyUserId && !isInternal) {
        await storage.createNotification({
          userId: notifyUserId,
          ticketId: ticket.id,
          type: "new_response",
          title: "New Response",
          message: `New response on ticket #${ticket.ticketNumber}`,
        });
        broadcast(notifyUserId, { type: "new_response", ticketId: ticket.id, response });
      }
      
      res.status(201).json(response);
    } catch (error) {
      console.error("Error creating response:", error);
      res.status(500).json({ message: "Failed to create response" });
    }
  });

  app.get("/api/agents/metrics", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const metrics = await storage.getAgentsMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching agent metrics:", error);
      res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  app.patch("/api/agents/:id/availability", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { isAvailable } = req.body;
      await storage.updateAgentAvailability(req.params.id, isAvailable);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating availability:", error);
      res.status(500).json({ message: "Failed to update availability" });
    }
  });

  app.get("/api/sla-rules", isAuthenticated, async (req: any, res) => {
    try {
      const rules = await storage.getSlaRules();
      res.json(rules);
    } catch (error) {
      console.error("Error fetching SLA rules:", error);
      res.status(500).json({ message: "Failed to fetch SLA rules" });
    }
  });

  app.post("/api/sla-rules/initialize", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      await storage.initializeSlaRules();
      const rules = await storage.getSlaRules();
      res.json(rules);
    } catch (error) {
      console.error("Error initializing SLA rules:", error);
      res.status(500).json({ message: "Failed to initialize SLA rules" });
    }
  });

  app.put("/api/sla-rules/:priority", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await ensureProfile(userId);
      
      if (profile.role !== "supervisor") {
        return res.status(403).json({ message: "Access denied" });
      }
      
      const { responseTimeMinutes, resolutionTimeMinutes } = req.body;
      const priority = req.params.priority as any;
      
      const rule = await storage.upsertSlaRule({
        priority,
        responseTimeMinutes,
        resolutionTimeMinutes,
      });
      
      res.json(rule);
    } catch (error) {
      console.error("Error updating SLA rule:", error);
      res.status(500).json({ message: "Failed to update SLA rule" });
    }
  });

  app.get("/api/notifications", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch("/api/notifications/:id/read", isAuthenticated, async (req: any, res) => {
    try {
      await storage.markNotificationRead(req.params.id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking notification read:", error);
      res.status(500).json({ message: "Failed to mark notification read" });
    }
  });

  app.post("/api/notifications/mark-all-read", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.markAllNotificationsRead(userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error marking all notifications read:", error);
      res.status(500).json({ message: "Failed to mark notifications read" });
    }
  });

  return httpServer;
}
