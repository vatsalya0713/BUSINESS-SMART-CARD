import type { Metadata } from "next";

import { LeadsClient } from "@/features/leads/leads-client";
import { getServerServices } from "@/services/server";
import type { TeamMember } from "@/types";

export const metadata: Metadata = {
  title: "Leads",
};

export default async function LeadsPage() {
  const serverServices = getServerServices();
  const [ctx, leads, cards] = await Promise.all([
    serverServices.session.getCurrentContext(),
    serverServices.leads.list(),
    serverServices.cards.list({ scope: "all_accessible" }),
  ]);

  const orgIds = Array.from(
    new Set((ctx?.memberships ?? []).filter((m) => m.status === "active").map((m) => m.organizationId)),
  );
  const memberLists = await Promise.all(orgIds.map((orgId) => serverServices.team.list(orgId)));
  const teamMembersById = new Map<string, TeamMember>();
  for (const list of memberLists) {
    for (const m of list) {
      teamMembersById.set(m.id, m);
    }
  }

  return (
    <LeadsClient
      initialLeads={leads}
      cards={cards}
      teamMembers={Array.from(teamMembersById.values())}
    />
  );
}
