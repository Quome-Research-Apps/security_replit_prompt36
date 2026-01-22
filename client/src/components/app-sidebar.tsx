import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import type { UserProfile } from "@shared/schema";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Headphones,
  Home,
  Ticket,
  Plus,
  Users,
  BarChart3,
  Settings,
  LogOut,
  Inbox,
  CheckCircle,
} from "lucide-react";

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  
  const { data: profile } = useQuery<UserProfile>({
    queryKey: ["/api/profile"],
  });

  const role = profile?.role || "customer";

  const getInitials = (name?: string | null) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  const fullName = user ? `${user.firstName || ""} ${user.lastName || ""}`.trim() : "User";

  const customerItems = [
    { title: "My Tickets", url: "/", icon: Ticket },
    { title: "New Ticket", url: "/tickets/new", icon: Plus },
  ];

  const agentItems = [
    { title: "Dashboard", url: "/", icon: Home },
    { title: "My Queue", url: "/queue", icon: Inbox },
    { title: "All Tickets", url: "/tickets", icon: Ticket },
    { title: "Resolved", url: "/resolved", icon: CheckCircle },
  ];

  const supervisorItems = [
    { title: "Dashboard", url: "/", icon: Home },
    { title: "All Tickets", url: "/tickets", icon: Ticket },
    { title: "Agents", url: "/agents", icon: Users },
    { title: "Metrics", url: "/metrics", icon: BarChart3 },
    { title: "Settings", url: "/settings", icon: Settings },
  ];

  const menuItems = role === "supervisor" ? supervisorItems : role === "agent" ? agentItems : customerItems;

  return (
    <Sidebar>
      <SidebarHeader className="border-b p-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
            <Headphones className="w-5 h-5 text-primary-foreground" />
          </div>
          <span className="font-semibold">SupportDesk</span>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>
            {role === "supervisor" ? "Supervisor" : role === "agent" ? "Agent" : "Customer"} Menu
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton 
                    asChild 
                    isActive={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t p-4">
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="w-9 h-9">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" data-testid="text-user-name">{fullName}</p>
            <p className="text-xs text-muted-foreground capitalize">{role}</p>
          </div>
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start" 
          onClick={() => logout()}
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
