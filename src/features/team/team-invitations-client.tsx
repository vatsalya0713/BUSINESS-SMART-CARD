"use client";

import { LuMailPlus as MailPlus, LuRefreshCw as RefreshCw, LuCircleX as XCircle } from "react-icons/lu";
import { useState } from "react";
import { toast } from "sonner";

import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatDate } from "@/lib/format";
import { services } from "@/services";
import type { TeamInvitation, TeamRole } from "@/types";

export function TeamInvitationsClient({
  initialInvitations,
  departments,
}: {
  initialInvitations: TeamInvitation[];
  departments: string[];
}) {
  const [invitations, setInvitations] = useState(initialInvitations);
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [dept, setDept] = useState(departments[0] ?? "Marketing");
  const [role, setRole] = useState<TeamRole>("employee");

  async function sendInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) {
      toast.error("Enter a valid email address");
      return;
    }
    const res = await services.team.sendInvitation({ email, role, department: dept });
    if (res.ok && res.data) {
      setInvitations((prev) => [res.data!, ...prev]);
      setEmail("");
      setOpen(false);
      toast.success("Invitation sent (demo)");
    }
  }

  async function resend(id: string) {
    const res = await services.team.resendInvitation(id);
    if (res.ok && res.data) {
      setInvitations((prev) => prev.map((i) => (i.id === id ? res.data! : i)));
      toast.success("Invitation resent (demo)");
    }
  }

  async function revoke(id: string) {
    const res = await services.team.revokeInvitation(id);
    if (res.ok && res.data) {
      setInvitations((prev) => prev.map((i) => (i.id === id ? res.data! : i)));
      toast.success("Invitation revoked");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <MailPlus /> Invite Member
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Send Team Invitation</DialogTitle>
            </DialogHeader>
            <form onSubmit={sendInvite} className="space-y-4">
              <div className="space-y-1.5">
                <Label>Work Email</Label>
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.in" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Department</Label>
                  <Select value={dept} onValueChange={setDept}>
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
                <div className="space-y-1.5">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={(v) => setRole(v as TeamRole)}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(["admin", "manager", "employee"] as const).map((r) => (
                        <SelectItem key={r} value={r} className="capitalize">
                          {r}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button type="submit" className="w-full">
                Send Invitation
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-subtle text-xs text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Department &amp; Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Sent</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {invitations.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-3 font-medium">{inv.email}</td>
                <td className="px-4 py-3 text-xs capitalize text-muted-foreground">
                  {inv.department} · {inv.role}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={inv.status} />
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(inv.sentAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1.5">
                    {inv.status !== "accepted" && (
                      <Button size="xs" variant="outline" onClick={() => resend(inv.id)}>
                        <RefreshCw /> Resend
                      </Button>
                    )}
                    {inv.status === "pending" && (
                      <Button size="xs" variant="ghost" className="text-destructive" onClick={() => revoke(inv.id)}>
                        <XCircle /> Revoke
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
