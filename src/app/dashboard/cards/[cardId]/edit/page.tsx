import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { SimpleCardEditor } from "@/features/editor/simple-editor";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "Simple Card Editor",
};

export default async function SimpleEditCardPage({ params }: PageProps<"/dashboard/cards/[cardId]/edit">) {
  const { cardId } = await params;
  const card = await services.cards.getById(cardId);
  if (!card) notFound();

  return <SimpleCardEditor initialCard={card} />;
}
