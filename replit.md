# SupportDesk - Customer Support Ticketing System

## Overview

SupportDesk is a full-stack customer support ticketing system built with React, Express, and PostgreSQL. It provides role-based dashboards for customers, support agents, and supervisors to manage support tickets with SLA tracking, real-time notifications via WebSockets, and comprehensive metrics.

The application supports three user roles:
- **Customers**: Create and track support tickets
- **Agents**: Handle assigned tickets and manage workload
- **Supervisors**: Oversee all tickets, manage agents, configure SLA rules, and view metrics

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query (React Query) for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (light/dark mode support)
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite for development and production builds

The frontend follows a page-based architecture with shared components. Role-based routing displays different dashboards based on user profile (customer, agent, or supervisor).

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Authentication**: Replit Auth integration using OpenID Connect with Passport.js
- **Session Management**: PostgreSQL-backed sessions via connect-pg-simple
- **Real-time**: WebSocket server for live ticket updates and notifications
- **API Design**: RESTful JSON API endpoints under `/api/*`

### Data Storage
- **Database**: PostgreSQL with Drizzle ORM
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Key Tables**:
  - `users` and `sessions`: Authentication (required for Replit Auth)
  - `user_profiles`: Role and metrics for each user
  - `tickets`: Support tickets with status, priority, category, SLA tracking
  - `ticket_responses`: Conversation thread for each ticket
  - `sla_rules`: Configurable SLA timelines per priority level
  - `notifications`: User notification queue

### Authentication Flow
- Uses Replit Auth via OpenID Connect
- Session stored in PostgreSQL `sessions` table
- User data stored in `users` table with profile extension in `user_profiles`
- Middleware `isAuthenticated` protects API routes

### Real-time Updates
- WebSocket server on `/ws` path with session-based authentication
- Origin validation prevents cross-site WebSocket connections
- Session cookie signature verification ensures secure connections
- Events: ticket_created, ticket_updated, ticket_assigned, new_response, notification

### Security Features
- Role-based access control on all ticket endpoints
- Customers can only access their own tickets
- Agents/supervisors can access all tickets
- Role escalation prevention (users cannot self-promote to supervisor)
- Internal ticket notes hidden from customers
- Signed session cookies with expiry validation

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle Kit**: Database migrations stored in `/migrations`

### Authentication
- **Replit Auth**: OpenID Connect provider at `https://replit.com/oidc`
- Required environment variables: `REPL_ID`, `SESSION_SECRET`, `ISSUER_URL`

### Third-party Libraries
- **Recharts**: Charts and data visualization on metrics page
- **date-fns**: Date formatting and manipulation
- **Zod**: Runtime type validation for API inputs
- **embla-carousel-react**: Carousel component support

### Development Tools
- **Vite plugins**: Runtime error overlay, cartographer, dev banner (Replit-specific)
- **esbuild**: Server-side bundling for production builds