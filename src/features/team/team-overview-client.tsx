"use client";

import { LuBuilding2 as Building2, LuSave as Save, LuUpload as Upload, LuUsers as Users } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { ColorPicker } from "@/components/shared/color-picker";
import { FileUploader } from "@/components/shared/file-uploader";
import { SectionCard } from "@/components/shared/states";
import { StatCard } from "@/components/shared/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { services } from "@/services";
import type { Organization, TeamMember } from "@/types";

export function TeamOverviewClient({ initialOrg, members }: { initialOrg: Organization; members: TeamMember[] }) {
  const [org, setOrg] = useState(initialOrg);
  const [bulkCsv, setBulkCsv] = useState("name,email,department,designation\nAanya Verma,aanya@northstargrowth.in,Marketing,Brand Manager");
  const [bulkOpen, setBulkOpen] = useState(false);

  async function saveOrg(e: React.FormEvent) {
    e.preventDefault();
    await services.team.updateOrganization(org);
    toast.success("Organization branding updated (demo)");
  }

  const activeCards = members.filter((m) => m.cardStatus === "active").length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Team Seats Used" value={`${org.seatsUsed} / ${org.seatsTotal}`} format="raw" icon={Users} />
        <StatCard label="Active Employee Cards" value={activeCards} icon={Building2} />
        <StatCard label="Departments" value={org.departments.length} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <SectionCard
          title="Organization Branding"
          description="Applied as default branding for newly provisioned employee cards."
          actions={
            <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline">
                  <Upload /> Bulk Import CSV
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Bulk Import Team Members</DialogTitle>
                  <DialogDescription>Paste CSV rows to preview bulk provisioning (Phase 1 demo UI).</DialogDescription>
                </DialogHeader>
                <Textarea rows={5} value={bulkCsv} onChange={(e) => setBulkCsv(e.target.value)} className="font-mono text-xs" />
                <Button
                  type="button"
                  onClick={() => {
                    const rows = Math.max(0, bulkCsv.trim().split("\n").length - 1);
                    setBulkOpen(false);
                    toast.success(`Validated ${rows} member row(s) for import (demo)`);
                  }}
                >
                  Validate &amp; Import
                </Button>
              </DialogContent>
            </Dialog>
          }
        >
          <form onSubmit={saveOrg} className="space-y-4">
            <FileUploader
              variant="avatar"
              label="Organization Logo"
              value={org.logoUrl}
              onChange={(url) => setOrg((o) => ({ ...o, logoUrl: url }))}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-name">Organization Name</Label>
                <Input id="org-name" value={org.name} onChange={(e) => setOrg((o) => ({ ...o, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-industry">Industry</Label>
                <Input id="org-industry" value={org.industry} onChange={(e) => setOrg((o) => ({ ...o, industry: e.target.value }))} />
              </div>
            </div>
            <ColorPicker label="Brand Colour" value={org.brandColor} onChange={(hex) => setOrg((o) => ({ ...o, brandColor: hex }))} />
            <Button type="submit">
              <Save /> Save Branding
            </Button>
          </form>
        </SectionCard>

        <SectionCard
          title="Departments & Roles"
          description="Permission enforcement occurs server-side in Phase 2."
          actions={
            <Button size="sm" variant="outline" asChild>
              <Link href="/dashboard/team/members">Manage members</Link>
            </Button>
          }
        >
          <div className="space-y-4">
            <div>
              <p className="type-overline text-muted-foreground">Active Departments</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {org.departments.map((d) => (
                  <Badge key={d} variant="secondary">
                    {d}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="border-t pt-4">
              <p className="type-overline text-muted-foreground">Workspace Roles</p>
              <ul className="mt-2 space-y-2 text-xs text-muted-foreground">
                <li><strong className="text-foreground">Owner:</strong> Full billing, domain &amp; team control</li>
                <li><strong className="text-foreground">Admin:</strong> Members, integrations &amp; org branding</li>
                <li><strong className="text-foreground">Manager:</strong> Department cards &amp; leads</li>
                <li><strong className="text-foreground">Employee:</strong> Own card &amp; personal analytics</li>
              </ul>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
