import type { Metadata } from "next";

import { TeamOverviewClient } from "@/features/team/team-overview-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Team Overview",
};

export default async function TeamOverviewPage() {
  const [org, members] = await Promise.all([services.team.getOrganization(), services.team.listMembers()]);
  return <TeamOverviewClient initialOrg={org} members={members} />;
}
