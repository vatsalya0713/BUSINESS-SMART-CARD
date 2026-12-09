import type { Metadata } from "next";

import { ContactsClient } from "@/features/leads/contacts-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Contacts",
};

export default async function ContactsPage() {
  const contacts = await getServerServices().contacts.list();
  return <ContactsClient initialContacts={contacts} />;
}
