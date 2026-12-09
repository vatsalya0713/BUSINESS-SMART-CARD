import type { Metadata } from "next";

import { MyCardsClient } from "@/features/cards/my-cards-client";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "My Cards",
};

export default async function DashboardCardsPage() {
  const user = await services.session.getCurrentUser();
  const cards = await services.cards.list({ ownerId: user.id });
  return <MyCardsClient initialCards={cards} />;
}
