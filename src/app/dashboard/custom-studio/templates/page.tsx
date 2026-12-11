import type { Metadata } from "next";

import { CustomTemplatesLibraryClient } from "@/features/custom-studio/custom-templates-library-client";
import { getServerServices } from "@/services/server";

export const metadata: Metadata = {
  title: "My Custom Templates · AI Custom Studio",
};

export default async function CustomTemplatesLibraryPage() {
  const serverServices = getServerServices();
  const [templates, ctx] = await Promise.all([
    serverServices.customStudio.listMyTemplates({ status: "all" }),
    serverServices.session.getCurrentContext(),
  ]);

  const writableOrganizations = (ctx?.memberships ?? []).filter(
    (m) => m.status === "active" && ["owner", "admin", "manager", "editor"].includes(m.role),
  );

  return (
    <CustomTemplatesLibraryClient
      initialTemplates={templates}
      writableOrganizations={writableOrganizations}
    />
  );
}
