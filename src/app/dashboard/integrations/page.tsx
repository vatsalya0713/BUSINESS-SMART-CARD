"use client";

import { LuBlocks as Blocks, LuCheck as Check, LuSettings2 as Settings2 } from "react-icons/lu";
import { WhatsAppIcon } from "@/components/shared/social-icon";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { services } from "@/services";
import type { IntegrationRecord } from "@/types";

export default function IntegrationsPage() {
  const [items, setItems] = useState<IntegrationRecord[]>([]);
  const [configuring, setConfiguring] = useState<IntegrationRecord | null>(null);
  const [endpointUrl, setEndpointUrl] = useState("");

  useEffect(() => {
    let active = true;
    services.integrations.list().then((rows) => {
      if (active) setItems(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  async function toggle(item: IntegrationRecord) {
    const res = await services.integrations.toggle(item.id, !item.enabled);
    if (res.ok && res.data) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? res.data! : x)));
      toast.success(`${item.name} ${res.data.enabled ? "enabled" : "paused"} (demo)`);
    } else {
      toast.error(res.error ?? "Unable to update integration");
    }
  }

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!configuring) return;
    const res = await services.integrations.configure(configuring.id, {
      endpointUrl: endpointUrl.trim() || undefined,
    });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Enter a valid HTTPS webhook endpoint");
      return;
    }
    setItems((prev) => prev.map((x) => (x.id === configuring.id ? res.data! : x)));
    toast.success(`${configuring.name} configured (demo)`);
    setConfiguring(null);
    setEndpointUrl("");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Ecosystem"
        title="Integrations"
        description="Connect your enquiries, analytics and CRM workflows. Secrets never leave the server."
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col justify-between rounded-xl border bg-card p-5 shadow-xs">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  {item.key === "whatsapp_cloud" ? (
                    <WhatsAppIcon className="size-5 text-emerald-600" />
                  ) : (
                    <Blocks className="size-5" />
                  )}
                </span>
                <Switch
                  checked={item.enabled}
                  aria-label={`Toggle ${item.name}`}
                  onCheckedChange={() => toggle(item)}
                />
              </div>
              <div className="mt-4 flex items-center gap-2">
                <h2 className="type-h4">{item.name}</h2>
                <Badge variant="outline" className="text-[10px] uppercase">
                  {item.category}
                </Badge>
              </div>
              <p className="type-body-sm mt-1.5 text-muted-foreground">{item.description}</p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t pt-3">
              <span className={`inline-flex items-center gap-1 text-xs font-medium ${item.enabled ? "text-success" : "text-muted-foreground"}`}>
                {item.enabled && <Check className="size-3.5" />}
                {item.enabled ? "Connected (Demo)" : "Not connected"}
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
                <DialogDescription>Phase 2A stores no external secrets — test configuration UI only.</DialogDescription>
              </DialogHeader>
              <form onSubmit={saveConfig} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="int-key">Webhook Endpoint URL</Label>
                  <Input
                    id="int-key"
                    value={endpointUrl}
                    onChange={(e) => setEndpointUrl(e.target.value)}
                    placeholder="https://hooks.example.com/..."
                  />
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
