import type { Metadata } from "next";

import { TeamOverviewClient } from "@/features/team/team-overview-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Team Overview",
};

export default async function TeamOverviewPage() {
  const serverServices = getServerServices();
  const [org, members] = await Promise.all([
    serverServices.team.getOrganization(),
    serverServices.team.listMembers(),
  ]);
  return <TeamOverviewClient initialOrg={org} members={members} />;
}
