import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SimpleCardEditor } from "@/features/editor/simple-editor";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Simple Card Editor",
};

export default async function SimpleEditCardPage({ params }: PageProps<"/dashboard/cards/[cardId]/edit">) {
  const { cardId } = await params;
  const serverServices = getServerServices();
  const [card, templates] = await Promise.all([
    serverServices.cards.getById(cardId),
    serverServices.templates.list(),
  ]);
  if (!card) notFound();

  return <SimpleCardEditor initialCard={card} initialTemplates={templates} />;
}
