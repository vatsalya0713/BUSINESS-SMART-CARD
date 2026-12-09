import type { Metadata } from "next";

import { QrManagerClient } from "@/features/qr/qr-manager";
import { services } from "@/services";

export const metadata: Metadata = {
  title: "QR Manager",
};

export default async function QrManagerPage({ searchParams }: PageProps<"/dashboard/qr">) {
  const sp = await searchParams;
  const user = await services.session.getCurrentUser();
  const [cards, history] = await Promise.all([
    services.cards.list({ ownerId: user.id }),
    services.qr.listHistory(),
  ]);
  const cardId = typeof sp.card === "string" ? sp.card : undefined;

  return <QrManagerClient cards={cards} initialHistory={history} initialCardId={cardId} />;
}
