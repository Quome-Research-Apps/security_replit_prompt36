import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Headphones, BarChart3, Clock, Shield, Users, Zap } from "lucide-react";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 backdrop-blur-lg bg-background/80 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <Headphones className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-lg">SupportDesk</span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <a href="/api/login">
                <Button data-testid="button-login">Sign In</Button>
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-16">
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-32 relative">
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
                Customer Support
                <span className="block text-primary">Made Simple</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
                Streamline your customer support with our powerful ticketing system. 
                Track issues, manage SLAs, and deliver exceptional customer experiences.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <a href="/api/login">
                  <Button size="lg" className="w-full sm:w-auto" data-testid="button-get-started">
                    Get Started Free
                  </Button>
                </a>
              </div>
              <div className="flex items-center justify-center gap-6 mt-8 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-chart-2" />
                  <span>Free forever plan</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-chart-3" />
                  <span>No credit card required</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-muted/30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-16">
              <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">
                Everything You Need
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Powerful features to help you manage customer support efficiently
              </p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="hover-elevate transition-all duration-300">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Headphones className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Ticket Management</h3>
                  <p className="text-muted-foreground">
                    Create, track, and resolve support tickets with ease. Organize by priority and category.
                  </p>
                </CardContent>
              </Card>
              <Card className="hover-elevate transition-all duration-300">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-chart-2/10 flex items-center justify-center mb-4">
                    <Users className="w-6 h-6 text-chart-2" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Team Collaboration</h3>
                  <p className="text-muted-foreground">
                    Assign tickets to agents, add internal notes, and collaborate on complex issues.
                  </p>
                </CardContent>
              </Card>
              <Card className="hover-elevate transition-all duration-300">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-chart-3/10 flex items-center justify-center mb-4">
                    <Clock className="w-6 h-6 text-chart-3" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">SLA Tracking</h3>
                  <p className="text-muted-foreground">
                    Set response and resolution time goals. Get alerted before deadlines are missed.
                  </p>
                </CardContent>
              </Card>
              <Card className="hover-elevate transition-all duration-300">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-chart-5/10 flex items-center justify-center mb-4">
                    <BarChart3 className="w-6 h-6 text-chart-5" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Analytics & Reports</h3>
                  <p className="text-muted-foreground">
                    Track agent performance, response times, and customer satisfaction metrics.
                  </p>
                </CardContent>
              </Card>
              <Card className="hover-elevate transition-all duration-300">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-chart-4/10 flex items-center justify-center mb-4">
                    <Zap className="w-6 h-6 text-chart-4" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Real-time Updates</h3>
                  <p className="text-muted-foreground">
                    Stay informed with instant notifications when tickets are updated or assigned.
                  </p>
                </CardContent>
              </Card>
              <Card className="hover-elevate transition-all duration-300">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <Shield className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">Role-Based Access</h3>
                  <p className="text-muted-foreground">
                    Customers, agents, and supervisors each get their own tailored experience.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <footer className="border-t py-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-md bg-primary flex items-center justify-center">
                  <Headphones className="w-4 h-4 text-primary-foreground" />
                </div>
                <span className="font-medium">SupportDesk</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Built with care for customer support teams everywhere.
              </p>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
