"use client";

import dynamic from "next/dynamic";

import { LoadingState } from "@/components/shared/states";
import type { BusinessCard, TemplateDefinition } from "@/types";

const DynamicAdvancedEditor = dynamic(() => import("./advanced-editor").then((m) => m.AdvancedCardEditor), {
  ssr: false,
  loading: () => <LoadingState label="Loading visual card studio…" />,
});

export function AdvancedEditorLoader({
  card,
  templates,
}: {
  card: BusinessCard;
  templates?: TemplateDefinition[];
}) {
  return <DynamicAdvancedEditor initialCard={card} initialTemplates={templates} />;
}
