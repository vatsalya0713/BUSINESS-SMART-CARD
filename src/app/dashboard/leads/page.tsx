import type { Metadata } from "next";

import { LeadsClient } from "@/features/leads/leads-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Leads",
};

export default async function LeadsPage() {
  const user = await services.session.getCurrentUser();
  const [leads, cards] = await Promise.all([
    services.leads.list(),
    services.cards.list({ ownerId: user.id }),
  ]);
  return <LeadsClient initialLeads={leads} cards={cards} />;
}
