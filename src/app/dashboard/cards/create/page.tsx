import type { Metadata } from "next";

import { CardWizard } from "@/features/cards/card-wizard";

export const metadata: Metadata = {
  title: "Create New Card",
};

export default async function CreateCardPage({ searchParams }: PageProps<"/dashboard/cards/create">) {
  const sp = await searchParams;
  const template = typeof sp.template === "string" ? sp.template : undefined;
  return <CardWizard initialTemplateId={template} />;
}
