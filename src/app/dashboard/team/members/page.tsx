import type { Metadata } from "next";

import { TeamMembersClient } from "@/features/team/team-members-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Team Members",
};

export default async function TeamMembersPage() {
  const serverServices = getServerServices();
  const [members, org] = await Promise.all([
    serverServices.team.listMembers(),
    serverServices.team.getOrganization(),
  ]);
  return (
    <TeamMembersClient
      organizationId={org.id}
      initialMembers={members}
      departments={org.departments}
    />
  );
}
