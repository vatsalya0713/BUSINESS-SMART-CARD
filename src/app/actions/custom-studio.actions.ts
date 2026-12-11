"use server";

import { revalidatePath } from "next/cache";

import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { getCardDesignAIStatus } from "@/services/ai/card-design-ai-provider";
import {
  CardDesignGenerationService,
  CardDesignVariationService,
} from "@/services/ai/card-design-generation-service";
import type {
  ApplyCustomTemplateInput,
  CustomTemplateListQuery,
  SaveCustomTemplateInput,
  UpdateCustomTemplateInput,
} from "@/services/contracts/custom-studio.contract";
import { errResult } from "@/services/errors";
import { getServerServices } from "@/services/server";
import type { AIDesignPreferencesInput, CardDesignDocument } from "@/types";

function revalidateCustomStudioPaths() {
  revalidatePath("/dashboard/custom-studio");
  revalidatePath("/dashboard/custom-studio/templates");
  revalidatePath("/dashboard/cards");
}

export async function getCustomStudioAIStatusAction() {
  return getCardDesignAIStatus();
}

export async function generateAIDesignAction(input: {
  prompt: string;
  preferences?: AIDesignPreferencesInput;
}) {
  if (isSupabaseProviderEnabled()) {
    return getServerServices().customStudio.generateDesign(input);
  }
  const ctx = await getServerServices().session.getCurrentContext();
  const userId = ctx?.user.id ?? "demo-studio-user";
  return new CardDesignGenerationService().generateDesign({
    userId,
    prompt: input.prompt,
    preferences: input.preferences,
  });
}

export async function createAIVariationAction(input: {
  baseDesign: CardDesignDocument;
  instruction?: string;
}) {
  if (isSupabaseProviderEnabled()) {
    return getServerServices().customStudio.createVariation(input);
  }
  const ctx = await getServerServices().session.getCurrentContext();
  const userId = ctx?.user.id ?? "demo-studio-user";
  return new CardDesignVariationService().createVariation({
    userId,
    baseDesign: input.baseDesign,
    instruction: input.instruction,
  });
}

export async function validateCustomDesignAction(design: unknown) {
  return getServerServices().customStudio.validateDesign(design);
}

export async function listCustomTemplatesAction(query?: CustomTemplateListQuery) {
  return getServerServices().customStudio.listMyTemplates(query);
}

export async function getCustomTemplateAction(id: string) {
  return getServerServices().customStudio.getCustomTemplate(id);
}

export async function saveCustomTemplateAction(input: SaveCustomTemplateInput) {
  const res = await getServerServices().customStudio.saveCustomTemplate(input);
  if (res.ok) revalidateCustomStudioPaths();
  return res;
}

export async function updateCustomTemplateAction(id: string, patch: UpdateCustomTemplateInput) {
  const res = await getServerServices().customStudio.updateCustomTemplate(id, patch);
  if (res.ok) revalidateCustomStudioPaths();
  return res;
}

export async function duplicateCustomTemplateAction(id: string) {
  const res = await getServerServices().customStudio.duplicateCustomTemplate(id);
  if (res.ok) revalidateCustomStudioPaths();
  return res;
}

export async function archiveCustomTemplateAction(id: string) {
  const res = await getServerServices().customStudio.archiveCustomTemplate(id);
  if (res.ok) revalidateCustomStudioPaths();
  return res;
}

export async function deleteCustomTemplateAction(id: string) {
  const res = await getServerServices().customStudio.deleteCustomTemplate(id);
  if (res.ok) revalidateCustomStudioPaths();
  return res;
}

export async function applyCustomTemplateToNewCardAction(input: ApplyCustomTemplateInput) {
  const res = await getServerServices().customStudio.applyTemplateToNewCard(input);
  if (res.ok) revalidateCustomStudioPaths();
  if (!res.ok && !res.errorCode) {
    return errResult("INTERNAL_ERROR", "Unable to apply template.");
  }
  return res;
}
