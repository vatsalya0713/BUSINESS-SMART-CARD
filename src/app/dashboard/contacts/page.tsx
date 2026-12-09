import type { Metadata } from "next";

import { ContactsClient } from "@/features/leads/contacts-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Contacts",
};

export default async function ContactsPage() {
  const contacts = await services.contacts.list();
  return <ContactsClient initialContacts={contacts} />;
}
