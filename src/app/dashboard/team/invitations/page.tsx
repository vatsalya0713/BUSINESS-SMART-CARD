import type { Metadata } from "next";

import { TeamInvitationsClient } from "@/features/team/team-invitations-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Team Invitations",
};

export default async function TeamInvitationsPage() {
  const [invitations, org] = await Promise.all([services.team.listInvitations(), services.team.getOrganization()]);
  return <TeamInvitationsClient initialInvitations={invitations} departments={org.departments} />;
}
