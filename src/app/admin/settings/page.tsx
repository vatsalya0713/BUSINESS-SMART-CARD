"use client";

import { LuSave as Save } from "react-icons/lu";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader, SectionCard } from "@/components/shared/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { services } from "@/services";

export default function AdminSettingsPage() {
  const [platformName, setPlatformName] = useState("Business Smart Card");
  const [supportEmail, setSupportEmail] = useState("support@businesssmartcard.in");
  const [aiAssistantFlag, setAiAssistantFlag] = useState(false);
  const [nfcCheckoutFlag, setNfcCheckoutFlag] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  useEffect(() => {
    let active = true;
    services.admin.getPlatformSettings().then((s) => {
      if (!active) return;
      setPlatformName(s.platformName);
      setSupportEmail(s.supportEmail);
      setAiAssistantFlag(s.aiAssistantEnabled);
      setNfcCheckoutFlag(s.nfcCatalogEnabled);
      setMaintenanceMode(s.maintenanceMode);
    });
    return () => {
      active = false;
    };
  }, []);

  async function saveSettings(nextMaintenance = maintenanceMode) {
    const res = await services.admin.updatePlatformSettings({
      platformName,
      supportEmail,
      aiAssistantEnabled: aiAssistantFlag,
      nfcCatalogEnabled: nfcCheckoutFlag,
      maintenanceMode: nextMaintenance,
    });
    if (res.ok) {
      toast.success("Platform settings saved (demo)");
    } else {
      toast.error(res.error ?? "Unable to update platform settings");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Configuration" title="Platform Settings" description="Global system settings and Phase 2 feature flags." />

      <SectionCard title="General Settings">
        <div className="max-w-xl space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="adm-pname">Platform Name</Label>
            <Input id="adm-pname" value={platformName} onChange={(e) => setPlatformName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="adm-email">Support Email</Label>
            <Input id="adm-email" value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} />
          </div>
          <Button onClick={() => saveSettings()}>
            <Save /> Save Settings
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Feature Flags">
        <div className="max-w-xl space-y-3">
          <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-medium">
                AI Identity Assistant <Badge variant="violet">Coming Soon</Badge>
              </p>
              <p className="text-xs text-muted-foreground">Bio writer &amp; multi-language card translation (planned post-Phase 1).</p>
            </div>
            <Switch checked={aiAssistantFlag} onCheckedChange={setAiAssistantFlag} />
          </div>

          <div className="flex items-center justify-between rounded-xl border bg-subtle p-4">
            <div>
              <p className="text-sm font-medium">Physical NFC Ordering Catalogue</p>
              <p className="text-xs text-muted-foreground">Display NFC Smart Card finishes in user workspace.</p>
            </div>
            <Switch checked={nfcCheckoutFlag} onCheckedChange={setNfcCheckoutFlag} />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-warning/30 bg-warning/5 p-4">
            <div>
              <p className="text-sm font-medium">Maintenance Mode</p>
              <p className="text-xs text-muted-foreground">Temporarily pause edits while keeping public cards online.</p>
            </div>
            <ConfirmDialog
              trigger={
                <Button size="sm" variant={maintenanceMode ? "default" : "outline"}>
                  {maintenanceMode ? "Disable" : "Enable"}
                </Button>
              }
              title={maintenanceMode ? "Disable maintenance mode?" : "Enable maintenance mode?"}
              description="Simulated toggle in demo service state."
              onConfirm={async () => {
                const next = !maintenanceMode;
                setMaintenanceMode(next);
                await saveSettings(next);
              }}
            />
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
