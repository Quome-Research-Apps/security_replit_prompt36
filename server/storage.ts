import { 
  tickets, 
  ticketResponses, 
  userProfiles, 
  slaRules, 
  notifications,
  type Ticket,
  type InsertTicket,
  type TicketResponse,
  type InsertTicketResponse,
  type UserProfile,
  type InsertUserProfile,
  type SlaRule,
  type InsertSlaRule,
  type Notification,
  type InsertNotification,
  type TicketWithDetails,
  type AgentMetrics,
} from "@shared/schema";
import { users, type User } from "@shared/models/auth";
import { db } from "./db";
import { eq, and, desc, isNull, sql, or, ne, inArray } from "drizzle-orm";

export interface IStorage {
  getProfile(userId: string): Promise<UserProfile | undefined>;
  createProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateProfile(userId: string, updates: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;
  
  getTicket(id: string): Promise<TicketWithDetails | undefined>;
  getTicketsByCustomer(customerId: string): Promise<TicketWithDetails[]>;
  getTicketsByAgent(agentId: string): Promise<TicketWithDetails[]>;
  getAllTickets(): Promise<TicketWithDetails[]>;
  getUnassignedTickets(): Promise<TicketWithDetails[]>;
  createTicket(ticket: InsertTicket): Promise<Ticket>;
  updateTicket(id: string, updates: Partial<InsertTicket>): Promise<Ticket | undefined>;
  getNextTicketNumber(): Promise<number>;
  
  getTicketResponses(ticketId: string): Promise<TicketResponse[]>;
  createTicketResponse(response: InsertTicketResponse): Promise<TicketResponse>;
  
  getAgentsMetrics(): Promise<AgentMetrics[]>;
  updateAgentAvailability(agentId: string, isAvailable: boolean): Promise<void>;
  
  getSlaRules(): Promise<SlaRule[]>;
  getSlaRule(priority: string): Promise<SlaRule | undefined>;
  upsertSlaRule(rule: InsertSlaRule): Promise<SlaRule>;
  initializeSlaRules(): Promise<void>;
  
  getNotifications(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile;
  }

  async createProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const [newProfile] = await db.insert(userProfiles).values(profile).returning();
    return newProfile;
  }

  async updateProfile(userId: string, updates: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    const [updated] = await db
      .update(userProfiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated;
  }

  async getTicket(id: string): Promise<TicketWithDetails | undefined> {
    const [ticket] = await db.select().from(tickets).where(eq(tickets.id, id));
    if (!ticket) return undefined;
    return this.enrichTicket(ticket);
  }

  async getTicketsByCustomer(customerId: string): Promise<TicketWithDetails[]> {
    const ticketList = await db
      .select()
      .from(tickets)
      .where(eq(tickets.customerId, customerId))
      .orderBy(desc(tickets.createdAt));
    return Promise.all(ticketList.map(t => this.enrichTicket(t)));
  }

  async getTicketsByAgent(agentId: string): Promise<TicketWithDetails[]> {
    const ticketList = await db
      .select()
      .from(tickets)
      .where(eq(tickets.assignedAgentId, agentId))
      .orderBy(desc(tickets.createdAt));
    return Promise.all(ticketList.map(t => this.enrichTicket(t)));
  }

  async getAllTickets(): Promise<TicketWithDetails[]> {
    const ticketList = await db
      .select()
      .from(tickets)
      .orderBy(desc(tickets.createdAt));
    return Promise.all(ticketList.map(t => this.enrichTicket(t)));
  }

  async getUnassignedTickets(): Promise<TicketWithDetails[]> {
    const ticketList = await db
      .select()
      .from(tickets)
      .where(and(isNull(tickets.assignedAgentId), eq(tickets.status, "open")))
      .orderBy(desc(tickets.createdAt));
    return Promise.all(ticketList.map(t => this.enrichTicket(t)));
  }

  private async enrichTicket(ticket: Ticket): Promise<TicketWithDetails> {
    const responses = await db.select().from(ticketResponses).where(eq(ticketResponses.ticketId, ticket.id));
    
    let customerName: string | undefined;
    let agentName: string | undefined;
    
    const [customer] = await db.select().from(users).where(eq(users.id, ticket.customerId));
    if (customer) {
      customerName = [customer.firstName, customer.lastName].filter(Boolean).join(" ") || customer.email || "Customer";
    }
    
    if (ticket.assignedAgentId) {
      const [agent] = await db.select().from(users).where(eq(users.id, ticket.assignedAgentId));
      if (agent) {
        agentName = [agent.firstName, agent.lastName].filter(Boolean).join(" ") || agent.email || "Agent";
      }
    }

    let slaStatus: "ok" | "warning" | "breached" | undefined;
    if (ticket.slaDeadline && ticket.status !== "resolved" && ticket.status !== "closed") {
      const now = new Date();
      const deadline = new Date(ticket.slaDeadline);
      const timeLeft = deadline.getTime() - now.getTime();
      const hourInMs = 60 * 60 * 1000;
      
      if (timeLeft < 0) {
        slaStatus = "breached";
      } else if (timeLeft < hourInMs) {
        slaStatus = "warning";
      } else {
        slaStatus = "ok";
      }
    }

    return {
      ...ticket,
      responses,
      customerName,
      agentName,
      slaStatus,
    };
  }

  async createTicket(ticket: InsertTicket): Promise<Ticket> {
    const ticketNumber = await this.getNextTicketNumber();
    
    const slaRule = await this.getSlaRule(ticket.priority);
    let slaDeadline: Date | undefined;
    if (slaRule) {
      slaDeadline = new Date(Date.now() + slaRule.resolutionTimeMinutes * 60 * 1000);
    }

    const [newTicket] = await db
      .insert(tickets)
      .values({ ...ticket, ticketNumber, slaDeadline })
      .returning();
    return newTicket;
  }

  async updateTicket(id: string, updates: Partial<InsertTicket> & { 
    resolvedAt?: Date | null; 
    closedAt?: Date | null;
    firstResponseAt?: Date | null;
  }): Promise<Ticket | undefined> {
    const [updated] = await db
      .update(tickets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(tickets.id, id))
      .returning();
    return updated;
  }

  async getNextTicketNumber(): Promise<number> {
    const result = await db.select({ max: sql<number>`COALESCE(MAX(ticket_number), 0)` }).from(tickets);
    return (result[0]?.max || 0) + 1;
  }

  async getTicketResponses(ticketId: string): Promise<TicketResponse[]> {
    return db
      .select()
      .from(ticketResponses)
      .where(eq(ticketResponses.ticketId, ticketId))
      .orderBy(ticketResponses.createdAt);
  }

  async createTicketResponse(response: InsertTicketResponse): Promise<TicketResponse> {
    const [newResponse] = await db.insert(ticketResponses).values(response).returning();
    return newResponse;
  }

  async getAgentsMetrics(): Promise<AgentMetrics[]> {
    const agentProfiles = await db
      .select()
      .from(userProfiles)
      .where(or(eq(userProfiles.role, "agent"), eq(userProfiles.role, "supervisor")));
    
    const metrics: AgentMetrics[] = [];
    
    for (const profile of agentProfiles) {
      const [user] = await db.select().from(users).where(eq(users.id, profile.userId));
      if (!user) continue;
      
      const name = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email || "Agent";
      
      metrics.push({
        id: profile.userId,
        name,
        ticketsAssigned: profile.ticketsAssigned || 0,
        ticketsResolved: profile.ticketsResolved || 0,
        avgResponseTime: profile.avgResponseTime,
        avgResolutionTime: profile.avgResolutionTime,
        isAvailable: profile.isAvailable ?? true,
      });
    }
    
    return metrics;
  }

  async updateAgentAvailability(agentId: string, isAvailable: boolean): Promise<void> {
    await db
      .update(userProfiles)
      .set({ isAvailable, updatedAt: new Date() })
      .where(eq(userProfiles.userId, agentId));
  }

  async getSlaRules(): Promise<SlaRule[]> {
    return db.select().from(slaRules);
  }

  async getSlaRule(priority: string): Promise<SlaRule | undefined> {
    const [rule] = await db.select().from(slaRules).where(eq(slaRules.priority, priority as any));
    return rule;
  }

  async upsertSlaRule(rule: InsertSlaRule): Promise<SlaRule> {
    const [newRule] = await db
      .insert(slaRules)
      .values(rule)
      .onConflictDoUpdate({
        target: slaRules.priority,
        set: {
          responseTimeMinutes: rule.responseTimeMinutes,
          resolutionTimeMinutes: rule.resolutionTimeMinutes,
        },
      })
      .returning();
    return newRule;
  }

  async initializeSlaRules(): Promise<void> {
    const defaults = [
      { priority: "urgent" as const, responseTimeMinutes: 15, resolutionTimeMinutes: 120 },
      { priority: "high" as const, responseTimeMinutes: 30, resolutionTimeMinutes: 240 },
      { priority: "medium" as const, responseTimeMinutes: 60, resolutionTimeMinutes: 480 },
      { priority: "low" as const, responseTimeMinutes: 120, resolutionTimeMinutes: 1440 },
    ];
    
    for (const rule of defaults) {
      await this.upsertSlaRule(rule);
    }
  }

  async getNotifications(userId: string): Promise<Notification[]> {
    return db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async markNotificationRead(id: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));
  }
}

export const storage = new DatabaseStorage();
