"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { services } from "@/services";
import type { AdminOrganization } from "@/types";

export default function AdminOrganizationsPage() {
  const [orgs, setOrgs] = useState<AdminOrganization[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    services.admin.listOrganizations().then(setOrgs);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orgs.filter((o) => !q || o.name.toLowerCase().includes(q) || o.ownerName.toLowerCase().includes(q));
  }, [orgs, search]);

  async function toggleStatus(org: AdminOrganization) {
    const next = org.status === "suspended" ? "active" : "suspended";
    const res = await services.admin.updateOrganizationStatus(org.id, next);
    if (res.ok && res.data) {
      setOrgs((prev) => prev.map((x) => (x.id === org.id ? res.data! : x)));
      toast.success(`Organization marked ${next} (demo)`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Directory" title="Organizations" description="Manage business accounts, seat utilisation and status." />
      <SearchInput value={search} onChange={setSearch} placeholder="Search organizations…" />

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Organization</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 font-medium">Seats</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((o) => (
              <tr key={o.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{o.name}</p>
                  <p className="text-xs text-muted-foreground">{o.industry}</p>
                </td>
                <td className="px-4 py-3 text-xs">{o.ownerName}</td>
                <td className="px-4 py-3 text-xs tabular-nums">
                  {o.seatsUsed} / {o.seatsTotal}
                </td>
                <td className="px-4 py-3 text-xs font-medium uppercase">{o.planId}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <Button size="xs" variant="outline" onClick={() => toggleStatus(o)}>
                    {o.status === "suspended" ? "Activate" : "Suspend"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
