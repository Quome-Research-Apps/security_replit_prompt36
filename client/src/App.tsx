import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeToggle } from "@/components/theme-toggle";
import { LandingPage } from "@/components/landing-page";
import { AppSidebar } from "@/components/app-sidebar";
import { NotificationBell } from "@/components/notification-bell";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { CustomerDashboard } from "@/pages/customer-dashboard";
import { AgentDashboard } from "@/pages/agent-dashboard";
import { SupervisorDashboard } from "@/pages/supervisor-dashboard";
import { CreateTicketPage } from "@/pages/create-ticket";
import { TicketDetailPage } from "@/pages/ticket-detail";
import { TicketsListPage } from "@/pages/tickets-list";
import { AgentsPage } from "@/pages/agents";
import { MetricsPage } from "@/pages/metrics";
import { SettingsPage } from "@/pages/settings";
import NotFound from "@/pages/not-found";
import { useAuth } from "@/hooks/use-auth";
import { useWebSocket } from "@/hooks/use-websocket";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserProfile } from "@shared/schema";

function DashboardRouter() {
  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (profile?.role === "supervisor") {
    return <SupervisorDashboard />;
  }

  if (profile?.role === "agent") {
    return <AgentDashboard />;
  }

  return <CustomerDashboard />;
}

function AuthenticatedLayout() {
  const { user } = useAuth();
  useWebSocket(!!user);
  
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center justify-between gap-4 p-3 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger data-testid="button-sidebar-toggle" />
            <div className="flex items-center gap-2">
              <NotificationBell />
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto bg-muted/30">
            <Switch>
              <Route path="/" component={DashboardRouter} />
              <Route path="/tickets/new" component={CreateTicketPage} />
              <Route path="/tickets/:id" component={TicketDetailPage} />
              <Route path="/tickets" component={TicketsListPage} />
              <Route path="/queue" component={AgentDashboard} />
              <Route path="/resolved" component={TicketsListPage} />
              <Route path="/agents" component={AgentsPage} />
              <Route path="/metrics" component={MetricsPage} />
              <Route path="/settings" component={SettingsPage} />
              <Route component={NotFound} />
            </Switch>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function AppRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return <AuthenticatedLayout />;
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="supportdesk-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <AppRouter />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
