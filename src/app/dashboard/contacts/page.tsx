import type { Metadata } from "next";

import { ContactsClient } from "@/features/leads/contacts-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Contacts",
};

export default async function ContactsPage() {
  const serverServices = getServerServices();
  const [ctx, contacts, cards] = await Promise.all([
    serverServices.session.getCurrentContext(),
    serverServices.contacts.list(),
    serverServices.cards.list({ scope: "all_accessible" }),
  ]);

  const writableOrganizations = (ctx?.memberships ?? []).filter(
    (m) => m.status === "active" && ["owner", "admin", "manager", "editor"].includes(m.role),
  );

  return (
    <ContactsClient
      initialContacts={contacts}
      cards={cards}
      writableOrganizations={writableOrganizations}
    />
  );
}
