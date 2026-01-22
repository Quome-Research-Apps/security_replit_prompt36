import { useQuery, useMutation } from "@tanstack/react-query";
import { Settings as SettingsIcon, Clock, Save, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { SlaRule } from "@shared/schema";
import { useState, useEffect } from "react";

const priorityLabels: Record<string, { label: string; description: string }> = {
  urgent: { label: "Urgent", description: "Critical issues requiring immediate attention" },
  high: { label: "High", description: "Important issues that need quick resolution" },
  medium: { label: "Medium", description: "Standard priority for regular issues" },
  low: { label: "Low", description: "Non-critical issues that can wait" },
};

export function SettingsPage() {
  const { toast } = useToast();
  const [slaValues, setSlaValues] = useState<Record<string, { response: number; resolution: number }>>({});

  const { data: slaRules = [], isLoading } = useQuery<SlaRule[]>({
    queryKey: ["/api/sla-rules"],
  });

  useEffect(() => {
    if (slaRules.length > 0) {
      const values: Record<string, { response: number; resolution: number }> = {};
      slaRules.forEach(rule => {
        values[rule.priority] = {
          response: rule.responseTimeMinutes,
          resolution: rule.resolutionTimeMinutes,
        };
      });
      setSlaValues(values);
    }
  }, [slaRules]);

  const updateSlaMutation = useMutation({
    mutationFn: async (data: { priority: string; responseTimeMinutes: number; resolutionTimeMinutes: number }) => {
      return apiRequest("PUT", `/api/sla-rules/${data.priority}`, {
        responseTimeMinutes: data.responseTimeMinutes,
        resolutionTimeMinutes: data.resolutionTimeMinutes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sla-rules"] });
      toast({ title: "SLA rule updated" });
    },
    onError: () => {
      toast({ title: "Failed to update SLA rule", variant: "destructive" });
    },
  });

  const initializeSlaMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/sla-rules/initialize");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/sla-rules"] });
      toast({ title: "SLA rules initialized" });
    },
  });

  const handleSave = (priority: string) => {
    const values = slaValues[priority];
    if (values) {
      updateSlaMutation.mutate({
        priority,
        responseTimeMinutes: values.response,
        resolutionTimeMinutes: values.resolution,
      });
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="space-y-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </div>
    );
  }

  const priorities = ["urgent", "high", "medium", "low"];

  return (
    <div className="p-6 space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Configure SLA rules and system preferences</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                SLA Rules
              </CardTitle>
              <CardDescription>
                Define response and resolution time targets for each priority level
              </CardDescription>
            </div>
            {slaRules.length === 0 && (
              <Button 
                variant="outline"
                onClick={() => initializeSlaMutation.mutate()}
                disabled={initializeSlaMutation.isPending}
                data-testid="button-initialize-sla"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Initialize Defaults
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {slaRules.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <SettingsIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No SLA rules configured yet.</p>
              <p className="text-sm">Click "Initialize Defaults" to set up default SLA rules.</p>
            </div>
          ) : (
            priorities.map((priority) => {
              const rule = slaRules.find(r => r.priority === priority);
              const values = slaValues[priority] || { response: 0, resolution: 0 };
              const config = priorityLabels[priority];

              return (
                <div key={priority} className="space-y-4 pb-6 border-b last:border-0">
                  <div>
                    <h3 className="font-medium capitalize">{config.label} Priority</h3>
                    <p className="text-sm text-muted-foreground">{config.description}</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor={`response-${priority}`}>
                        First Response Time (minutes)
                      </Label>
                      <Input
                        id={`response-${priority}`}
                        type="number"
                        min={1}
                        value={values.response}
                        onChange={(e) => setSlaValues(prev => ({
                          ...prev,
                          [priority]: { ...prev[priority], response: parseInt(e.target.value) || 0 },
                        }))}
                        data-testid={`input-response-${priority}`}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`resolution-${priority}`}>
                        Resolution Time (minutes)
                      </Label>
                      <Input
                        id={`resolution-${priority}`}
                        type="number"
                        min={1}
                        value={values.resolution}
                        onChange={(e) => setSlaValues(prev => ({
                          ...prev,
                          [priority]: { ...prev[priority], resolution: parseInt(e.target.value) || 0 },
                        }))}
                        data-testid={`input-resolution-${priority}`}
                      />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => handleSave(priority)}
                    disabled={updateSlaMutation.isPending}
                    data-testid={`button-save-${priority}`}
                  >
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </Button>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
