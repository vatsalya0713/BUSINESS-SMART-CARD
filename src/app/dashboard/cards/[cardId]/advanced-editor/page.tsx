import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdvancedEditorLoader } from "@/features/editor/advanced-editor-loader";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "Advanced Card Editor",
};

export default async function AdvancedEditorPage({ params }: PageProps<"/dashboard/cards/[cardId]/advanced-editor">) {
  const { cardId } = await params;
  const serverServices = getServerServices();
  const [card, templates] = await Promise.all([
    serverServices.cards.getById(cardId),
    serverServices.templates.list(),
  ]);
  if (!card) notFound();

  return <AdvancedEditorLoader card={card} templates={templates} />;
}
