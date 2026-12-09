import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AdvancedEditorLoader } from "@/features/editor/advanced-editor-loader";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Advanced Card Editor",
};

export default async function AdvancedEditorPage({ params }: PageProps<"/dashboard/cards/[cardId]/advanced-editor">) {
  const { cardId } = await params;
  const card = await services.cards.getById(cardId);
  if (!card) notFound();

  return <AdvancedEditorLoader card={card} />;
}
