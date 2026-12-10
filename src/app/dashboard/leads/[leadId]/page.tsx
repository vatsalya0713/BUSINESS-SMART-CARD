import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LeadDetailClient } from "@/features/leads/lead-detail-client";
import { getServerServices } from "@/services/server";
import type { TeamMember } from "@/types";

export const metadata: Metadata = {
  title: "Lead Detail",
};

export default async function LeadDetailPage({ params }: PageProps<"/dashboard/leads/[leadId]">) {
  const { leadId } = await params;
  const serverServices = getServerServices();
  const [ctx, lead] = await Promise.all([
    serverServices.session.getCurrentContext(),
    serverServices.leads.getById(leadId),
  ]);

  if (!lead) {
    notFound();
  }

  let orgMembers: TeamMember[] = [];
  let canAssign = false;
  if (lead.ownershipType === "organization" && lead.organizationId) {
    const callerMem = ctx?.memberships.find(
      (m) => m.organizationId === lead.organizationId && m.status === "active",
    );
    canAssign = Boolean(callerMem && ["owner", "admin", "manager"].includes(callerMem.role));
    orgMembers = await serverServices.team.list(lead.organizationId);
  }

  const card = await serverServices.cards.getById(lead.cardId);

  return (
    <LeadDetailClient
      initialLead={lead}
      card={card}
      orgMembers={orgMembers}
      canAssign={canAssign}
    />
  );
}
