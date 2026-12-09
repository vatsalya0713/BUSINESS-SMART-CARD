import type { Metadata } from "next";

import { CardWizard } from "@/features/cards/card-wizard";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Create New Card",
};

export default async function CreateCardPage({ searchParams }: PageProps<"/dashboard/cards/create">) {
  const sp = await searchParams;
  const template = typeof sp.template === "string" ? sp.template : undefined;
  const serverServices = getServerServices();
  const [templates, ctx] = await Promise.all([
    serverServices.templates.list(),
    serverServices.session.getCurrentContext(),
  ]);
  return (
    <CardWizard
      initialTemplateId={template}
      initialTemplates={templates}
      activeOrganizationId={ctx?.activeOrganization?.id}
    />
  );
}
