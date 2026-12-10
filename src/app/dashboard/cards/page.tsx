import type { Metadata } from "next";

import { MyCardsClient } from "@/features/cards/my-cards-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "My Cards",
};

export default async function DashboardCardsPage() {
  const serverServices = getServerServices();
  const user = await serverServices.session.getCurrentUser();
  const [cards, templates] = await Promise.all([
    user ? serverServices.cards.list({ scope: "all_accessible" }) : Promise.resolve([]),
    serverServices.templates.list(),
  ]);
  return <MyCardsClient initialCards={cards} templates={templates} />;
}
