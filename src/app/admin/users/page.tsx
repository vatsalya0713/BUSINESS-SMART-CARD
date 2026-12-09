"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { initials } from "@/lib/format";
import { services } from "@/services";
import type { User, UserStatus } from "@/types";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "all">("all");
  const [selected, setSelected] = useState<User | null>(null);

  useEffect(() => {
    services.admin.listUsers().then(setUsers);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => statusFilter === "all" || u.status === statusFilter)
      .filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));
  }, [users, search, statusFilter]);

  async function setStatus(id: string, status: UserStatus) {
    const res = await services.admin.updateUserStatus(id, status);
    if (res.ok && res.data) {
      setUsers((prev) => prev.map((u) => (u.id === id ? res.data! : u)));
      if (selected?.id === id) setSelected(res.data);
      toast.success(`User status set to ${status} (demo)`);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Directory" title="Users" description="Search platform users, inspect account details and manage status." />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search users by name or email…" />
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as UserStatus | "all")}>
          <SelectTrigger className="w-40" aria-label="Filter user status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="invited">Invited</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
            <SelectItem value="deactivated">Deactivated</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Plan</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-8">
                      {u.avatarUrl && <AvatarImage src={u.avatarUrl} alt="" />}
                      <AvatarFallback>{initials(u.name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{u.name}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs capitalize">{u.accountType}</td>
                <td className="px-4 py-3 text-xs font-medium uppercase">{u.planId}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="flex justify-end gap-1.5">
                    <Button size="xs" variant="outline" onClick={() => setSelected(u)}>
                      Details
                    </Button>
                    {u.status === "suspended" ? (
                      <Button size="xs" variant="outline" onClick={() => setStatus(u.id, "active")}>
                        Activate
                      </Button>
                    ) : (
                      <Button size="xs" variant="ghost" className="text-destructive" onClick={() => setStatus(u.id, "suspended")}>
                        Suspend
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent>
          {selected && (
            <div className="space-y-5 p-1">
              <SheetHeader>
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>{selected.email}</SheetDescription>
              </SheetHeader>
              <dl className="grid grid-cols-2 gap-3 rounded-xl border bg-subtle p-4 text-xs">
                <div>
                  <dt className="text-muted-foreground">Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={selected.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Plan</dt>
                  <dd className="mt-1 font-semibold uppercase">{selected.planId}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Country</dt>
                  <dd className="mt-1 font-medium">{selected.country}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Joined</dt>
                  <dd className="mt-1 font-medium">{selected.createdAt}</dd>
                </div>
              </dl>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setStatus(selected.id, "active")}>
                  Mark Active
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setStatus(selected.id, "suspended")}>
                  Suspend User
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
