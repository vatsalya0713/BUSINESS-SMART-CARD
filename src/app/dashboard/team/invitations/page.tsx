import type { Metadata } from "next";

import { TeamInvitationsClient } from "@/features/team/team-invitations-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Team Invitations",
};

export default async function TeamInvitationsPage() {
  const serverServices = getServerServices();
  const [invitations, org] = await Promise.all([
    serverServices.team.listInvitations(),
    serverServices.team.getOrganization(),
  ]);
  return <TeamInvitationsClient initialInvitations={invitations} departments={org.departments} />;
}
