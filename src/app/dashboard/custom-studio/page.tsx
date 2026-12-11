import type { Metadata } from "next";

import { CustomStudioHubClient } from "@/features/custom-studio/custom-studio-hub-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "AI Custom Card Studio",
};

export default async function CustomStudioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const templateId = typeof sp.templateId === "string" ? sp.templateId : undefined;
  const serverServices = getServerServices();

  const [aiStatus, templates, ctx, editingTemplate] = await Promise.all([
    serverServices.customStudio.getAIStatus(),
    serverServices.customStudio.listMyTemplates({ status: "all" }),
    serverServices.session.getCurrentContext(),
    templateId ? serverServices.customStudio.getCustomTemplate(templateId) : Promise.resolve(null),
  ]);

  const writableOrganizations = (ctx?.memberships ?? []).filter(
    (m) => m.status === "active" && ["owner", "admin", "manager", "editor"].includes(m.role),
  );

  return (
    <CustomStudioHubClient
      initialAIStatus={aiStatus}
      initialTemplates={templates}
      writableOrganizations={writableOrganizations}
      initialEditingTemplate={editingTemplate}
    />
  );
}
