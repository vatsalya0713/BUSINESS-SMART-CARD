import type { Metadata } from "next";

import { LeadsClient } from "@/features/leads/leads-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Leads",
};

export default async function LeadsPage() {
  const serverServices = getServerServices();
  const user = await serverServices.session.getCurrentUser();
  const [leads, cards] = await Promise.all([
    serverServices.leads.list(),
    user ? serverServices.cards.list({ ownerId: user.id }) : Promise.resolve([]),
  ]);
  return <LeadsClient initialLeads={leads} cards={cards} />;
}
