"use client";

import { LuPlus as Plus, LuTrash2 as Trash2, LuUsers as Users } from "react-icons/lu";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { initials } from "@/lib/format";
import { services } from "@/services";
import type { TeamMember, TeamRole } from "@/types";

const ROLES: TeamRole[] = ["owner", "admin", "manager", "editor", "viewer", "employee"];

export function TeamMembersClient({
  organizationId,
  initialMembers,
  departments,
}: {
  organizationId: string;
  initialMembers: TeamMember[];
  departments: string[];
}) {
  const [members, setMembers] = useState(initialMembers);
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("all");
  const [roleFilter, setRoleFilter] = useState<TeamRole | "all">("all");
  const [addOpen, setAddOpen] = useState(false);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newDesig, setNewDesig] = useState("");
  const [newDept, setNewDept] = useState(departments[0] ?? "Marketing");
  const [newRole, setNewRole] = useState<TeamRole>("employee");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members
      .filter((m) => dept === "all" || m.department === dept)
      .filter((m) => roleFilter === "all" || m.role === roleFilter)
      .filter((m) => !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q));
  }, [members, search, dept, roleFilter]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim() || !newEmail.includes("@")) {
      toast.error("Enter a valid name and work email");
      return;
    }
    const res = await services.team.addMember({
      name: newName,
      email: newEmail,
      designation: newDesig || "Team Member",
      department: newDept,
      role: newRole,
    });
    if (res.ok && res.data) {
      setMembers((prev) => [res.data!, ...prev]);
      setAddOpen(false);
      setNewName("");
      setNewEmail("");
      setNewDesig("");
      toast.success("Member added (demo)");
    }
  }

  async function changeRole(id: string, role: TeamRole) {
    const res = await services.team.updateMember(organizationId, id, { role });
    if (res.ok && res.data) {
      setMembers((prev) => prev.map((m) => (m.id === id ? res.data! : m)));
      toast.success(`Role updated to ${role}`);
    }
  }

  async function remove(id: string) {
    const res = await services.team.removeMember(organizationId, id);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to remove team member");
      return;
    }
    setMembers((prev) => prev.filter((m) => m.id !== id));
    toast.success("Member removed (demo)");
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput value={search} onChange={setSearch} placeholder="Search team members…" />
        <div className="flex flex-wrap items-center gap-2">
          <Select value={dept} onValueChange={setDept}>
            <SelectTrigger className="w-40" aria-label="Filter department">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All departments</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as TeamRole | "all")}>
            <SelectTrigger className="w-36" aria-label="Filter role">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {ROLES.map((r) => (
                <SelectItem key={r} value={r} className="capitalize">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus /> Add Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Team Member</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAdd} className="space-y-3">
                <div className="space-y-1">
                  <Label>Full Name</Label>
                  <Input value={newName} onChange={(e) => setNewName(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Work Email</Label>
                  <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
                </div>
                <div className="space-y-1">
                  <Label>Designation</Label>
                  <Input value={newDesig} onChange={(e) => setNewDesig(e.target.value)} placeholder="e.g. Account Executive" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label>Department</Label>
                    <Select value={newDept} onValueChange={setNewDept}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((d) => (
                          <SelectItem key={d} value={d}>
                            {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Role</Label>
                    <Select value={newRole} onValueChange={(v) => setNewRole(v as TeamRole)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r} className="capitalize">
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  Add to Workspace
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No matching members" description="Adjust your filters or add a new team member." />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-subtle text-xs text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Member</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Employee Card</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-8">
                        {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt="" />}
                        <AvatarFallback>{initials(m.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{m.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">{m.department}</td>
                  <td className="px-4 py-3">
                    <Select value={m.role} onValueChange={(v) => changeRole(m.id, v as TeamRole)}>
                      <SelectTrigger className="h-8 w-32 text-xs capitalize">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((r) => (
                          <SelectItem key={r} value={r} className="capitalize">
                            {r}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={m.cardStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      disabled={m.role === "owner"}
                      aria-label={`Remove ${m.name}`}
                      onClick={() => remove(m.id)}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
