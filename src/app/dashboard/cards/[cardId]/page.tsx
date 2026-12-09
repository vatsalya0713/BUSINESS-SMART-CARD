import { redirect } from "next/navigation";

export default async function CardIndexRedirect({ params }: PageProps<"/dashboard/cards/[cardId]">) {
  const { cardId } = await params;
  redirect(`/dashboard/cards/${encodeURIComponent(cardId)}/edit`);
}
