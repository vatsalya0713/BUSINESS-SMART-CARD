"use client";

import { useEffect, useMemo, useState } from "react";

import { SearchInput } from "@/components/shared/search-input";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDateTime } from "@/lib/format";
import { services } from "@/services";
import type { AuditLogEntry } from "@/types";

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState<AuditLogEntry["severity"] | "all">("all");

  useEffect(() => {
    services.admin.listAuditLogs().then(setLogs);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs
      .filter((l) => severity === "all" || l.severity === severity)
      .filter((l) => !q || l.actor.toLowerCase().includes(q) || l.action.toLowerCase().includes(q) || l.target.toLowerCase().includes(q));
  }, [logs, search, severity]);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Security" title="Audit Logs" description="Immutable event trail of administrative and billing actions (demo)." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search actor, action or target…" />
        <Select value={severity} onValueChange={(v) => setSeverity(v as AuditLogEntry["severity"] | "all")}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All severities</SelectItem>
            <SelectItem value="info">Info</SelectItem>
            <SelectItem value="warning">Warning</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Timestamp</th>
              <th className="px-4 py-3 font-medium">Actor</th>
              <th className="px-4 py-3 font-medium">Action</th>
              <th className="px-4 py-3 font-medium">Target</th>
              <th className="px-4 py-3 font-medium">IP</th>
              <th className="px-4 py-3 font-medium">Severity</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(l.createdAt)}</td>
                <td className="px-4 py-3 font-mono text-xs">{l.actor}</td>
                <td className="px-4 py-3 font-mono text-xs font-medium">{l.action}</td>
                <td className="px-4 py-3 text-xs">{l.target}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{l.ip}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={l.severity} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
