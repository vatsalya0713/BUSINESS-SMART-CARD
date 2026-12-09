"use client";

import { CheckCircle2, Globe, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader, SectionCard } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface DomainRow {
  id: string;
  domain: string;
  targetCard: string;
  status: "active" | "pending";
}

export default function CustomDomainsPage() {
  const [domains, setDomains] = useState<DomainRow[]>([
    { id: "dom_1", domain: "cards.northstargrowth.in", targetCard: "Aditi Sharma — Consulting", status: "active" },
    { id: "dom_2", domain: "connect.aditisharma.in", targetCard: "Speaker Profile", status: "pending" },
  ]);
  const [newDomain, setNewDomain] = useState("");
  const [removeId, setRemoveId] = useState<string | null>(null);

  function addDomain(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = newDomain.trim().toLowerCase().replace(/^https?:\/\//, "");
    if (!cleaned.includes(".")) {
      toast.error("Enter a valid domain such as cards.yourcompany.in");
      return;
    }
    setDomains((prev) => [
      { id: `dom_${Date.now()}`, domain: cleaned, targetCard: "Aditi Sharma — Consulting", status: "pending" },
      ...prev,
    ]);
    setNewDomain("");
    toast.success("Domain added (demo) — configure DNS CNAME below");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="White Label"
        title="Custom Domains"
        description="Serve your digital business cards on your own brand domain with automatic SSL."
      />

      <SectionCard title="Connect a Domain" description="Available on Business and Enterprise plans (Phase 1 demo UI).">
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
                  <StatusBadge status={d.status} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  CNAME → <span className="font-mono">cname.businesssmartcard.in</span> · Linked to {d.targetCard}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {d.status === "pending" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDomains((prev) => prev.map((x) => (x.id === d.id ? { ...x, status: "active" } : x)));
                      toast.success("DNS verified (demo)");
                    }}
                  >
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
        onConfirm={() => {
          setDomains((prev) => prev.filter((x) => x.id !== removeId));
          setRemoveId(null);
          toast.success("Domain removed (demo)");
        }}
      />
    </div>
  );
}
