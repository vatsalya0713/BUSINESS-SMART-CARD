import type { Metadata } from "next";

import { QrManagerClient } from "@/features/qr/qr-manager";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "QR Manager",
};

export default async function QrManagerPage({ searchParams }: PageProps<"/dashboard/qr">) {
  const sp = await searchParams;
  const serverServices = getServerServices();
  const user = await serverServices.session.getCurrentUser();
  const [cards, history] = await Promise.all([
    user ? serverServices.cards.list({ ownerId: user.id }) : Promise.resolve([]),
    serverServices.qr.list(),
  ]);
  const cardId = typeof sp.card === "string" ? sp.card : undefined;

  return <QrManagerClient cards={cards} initialHistory={history} initialCardId={cardId} />;
}
