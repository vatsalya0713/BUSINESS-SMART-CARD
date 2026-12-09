import type { Metadata } from "next";

import { TeamMembersClient } from "@/features/team/team-members-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Team Members",
};

export default async function TeamMembersPage() {
  const [members, org] = await Promise.all([services.team.listMembers(), services.team.getOrganization()]);
  return <TeamMembersClient initialMembers={members} departments={org.departments} />;
}
