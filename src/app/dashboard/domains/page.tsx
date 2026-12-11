"use client";

import { LuCircleCheck as CheckCircle2, LuGlobe as Globe, LuPlus as Plus, LuRefreshCw as RefreshCw, LuTrash2 as Trash2 } from "react-icons/lu";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader, SectionCard } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { services } from "@/services";
import type { DomainRecord } from "@/types";

export default function CustomDomainsPage() {
  const [domains, setDomains] = useState<DomainRecord[]>([]);
  const [newDomain, setNewDomain] = useState("");
  const [removeId, setRemoveId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    services.domains.list().then((items) => {
      if (active) setDomains(items);
    });
    return () => {
      active = false;
    };
  }, []);

  async function addDomain(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newDomain.trim().toLowerCase().replace(/^https?:\/\//, "");
    const res = await services.domains.add({ domain: cleaned });
    if (!res.ok || !res.data) {
      toast.error(res.error ?? "Enter a valid domain such as cards.yourcompany.in");
      return;
    }
    setDomains((prev) => [res.data!, ...prev]);
    setNewDomain("");
    toast.success("Domain added (demo) — configure DNS TXT/CNAME below");
  }

  async function verifyDomain(id: string) {
    const res = await services.domains.verifyDns(id);
    if (res.ok && res.data) {
      setDomains((prev) => prev.map((x) => (x.id === id ? res.data! : x)));
      toast.success("DNS verified (demo)");
    } else {
      toast.error(res.error ?? "Verification failed");
    }
  }

  async function confirmRemove() {
    if (!removeId) return;
    const res = await services.domains.remove(removeId);
    if (res.ok) {
      setDomains((prev) => prev.filter((x) => x.id !== removeId));
      toast.success("Domain removed (demo)");
    } else {
      toast.error(res.error ?? "Unable to remove domain");
    }
    setRemoveId(null);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="White Label"
        title="Custom Domains"
        description="Serve your digital business cards on your own brand domain with automatic SSL."
      />

      <SectionCard title="Connect a Domain" description="Available on Business and Enterprise plans (demo service mode).">
        <form onSubmit={addDomain} className="flex flex-col gap-3 sm:flex-row">
          <div className="flex-1">
            <Label htmlFor="dom-input" className="sr-only">
              Custom Domain
            </Label>
            <Input
              id="dom-input"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              placeholder="cards.yourcompany.in"
            />
          </div>
          <Button type="submit">
            <Plus /> Add Domain
          </Button>
        </form>
      </SectionCard>

      <SectionCard title="Configured Domains">
        <div className="space-y-3">
          {domains.map((d) => (
            <div key={d.id} className="flex flex-col justify-between gap-3 rounded-xl border bg-subtle p-4 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Globe className="size-4 text-primary" />
                  <span className="font-mono text-sm font-semibold">{d.domain}</span>
                  <StatusBadge status={d.status === "verified" ? "active" : d.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  TXT: <span className="font-mono">{d.dnsTxtRecord}</span> · Linked to {d.cardName ?? "Unassigned"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {d.status !== "verified" ? (
                  <Button size="sm" variant="outline" onClick={() => verifyDomain(d.id)}>
                    <RefreshCw /> Verify DNS
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                    <CheckCircle2 className="size-3.5" /> SSL Active
                  </span>
                )}
                <Button size="icon-sm" variant="ghost" aria-label={`Remove ${d.domain}`} onClick={() => setRemoveId(d.id)}>
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <ConfirmDialog
        open={!!removeId}
        onOpenChange={(o) => !o && setRemoveId(null)}
        title="Disconnect custom domain?"
        description="Visitors to this domain will no longer resolve to your digital card."
        confirmLabel="Remove domain"
        destructive
        onConfirm={confirmRemove}
      />
    </div>
  );
}
