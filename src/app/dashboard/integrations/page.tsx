"use client";

import { Blocks, Check, Settings2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  description: string;
  connected: boolean;
}

const INITIAL_INTEGRATIONS: IntegrationItem[] = [
  { id: "hubspot", name: "HubSpot CRM", category: "CRM", description: "Sync captured card enquiries directly into HubSpot contacts.", connected: true },
  { id: "zoho", name: "Zoho CRM", category: "CRM", description: "Push Indian & global leads to Zoho CRM modules automatically.", connected: false },
  { id: "whatsapp", name: "WhatsApp Business API", category: "Messaging", description: "Trigger instant welcome templates when someone scans your card.", connected: true },
  { id: "zapier", name: "Zapier & Webhooks", category: "Automation", description: "Connect enquiries and contact saves to 5,000+ apps.", connected: false },
  { id: "ga4", name: "Google Analytics 4", category: "Analytics", description: "Stream card view events to your GA4 measurement property.", connected: false },
  { id: "slack", name: "Slack Alerts", category: "Notifications", description: "Notify your sales channel whenever a high-intent lead arrives.", connected: false },
];

export default function IntegrationsPage() {
  const [items, setItems] = useState(INITIAL_INTEGRATIONS);
  const [configuring, setConfiguring] = useState<IntegrationItem | null>(null);
  const [apiKey, setApiKey] = useState("");

  function toggle(id: string) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = !item.connected;
        toast.success(`${item.name} ${next ? "enabled" : "paused"} (demo)`);
        return { ...item, connected: next };
      }),
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ecosystem"
        title="Integrations"
        description="Connect your enquiries, analytics and CRM workflows. Live webhook delivery arrives in Phase 2."
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-xs">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Blocks className="size-5" />
                </span>
                <Switch
                  checked={item.connected}
                  aria-label={`Toggle ${item.name}`}
                  onCheckedChange={() => toggle(item.id)}
                />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <h2 className="type-h4">{item.name}</h2>
                <Badge variant="outline" className="text-[10px]">
                  {item.category}
                </Badge>
              </div>
              <p className="type-body-sm mt-1.5 text-muted-foreground">{item.description}</p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t pt-3">
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${item.connected ? "text-success" : "text-muted-foreground"}`}>
                {item.connected && <Check className="size-3.5" />}
                {item.connected ? "Connected (Demo)" : "Not connected"}
              </span>
              <Button size="sm" variant="outline" onClick={() => setConfiguring(item)}>
                <Settings2 /> Configure
              </Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={!!configuring} onOpenChange={(o) => !o && setConfiguring(null)}>
        <DialogContent>
          {configuring && (
            <>
              <DialogHeader>
                <DialogTitle>Configure {configuring.name}</DialogTitle>
                <DialogDescription>Phase 1 stores no external secrets — test configuration UI only.</DialogDescription>
              </DialogHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setItems((prev) => prev.map((x) => (x.id === configuring.id ? { ...x, connected: true } : x)));
                  setConfiguring(null);
                  setApiKey("");
                  toast.success(`${configuring.name} configured (demo)`);
                }}
                className="space-y-4"
              >
                <div className="space-y-1.5">
                  <Label htmlFor="int-key">Webhook URL / API Token</Label>
                  <Input id="int-key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="https://hooks.example.com/..." />
                </div>
                <Button type="submit" className="w-full">
                  Save Configuration
                </Button>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
