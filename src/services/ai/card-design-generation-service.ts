import "server-only";

import {
  createVariationRequestSchema,
  generateAIDesignRequestSchema,
} from "@/lib/validations/custom-studio.schema";
import { errResult, okResult, type ServiceResult } from "@/services/errors";
import type {
  AIDesignPreferencesInput,
  AIGeneratedDesignPayload,
  CardDesignDocument,
} from "@/types/custom-studio";

import {
  createConfiguredCardDesignAIProvider,
  type CardDesignAIProvider,
} from "./card-design-ai-provider";
import { CardDesignPromptBuilder } from "./card-design-prompt-builder";
import { checkAndConsumeAiGenerationQuota } from "./card-design-rate-limit";
import { CardDesignSchemaValidator } from "./card-design-schema-validator";

export class CardDesignGenerationService {
  private readonly provider: CardDesignAIProvider | null;
  private readonly promptBuilder: CardDesignPromptBuilder;
  private readonly validator: CardDesignSchemaValidator;

  constructor(deps: {
    provider?: CardDesignAIProvider | null;
    promptBuilder?: CardDesignPromptBuilder;
    validator?: CardDesignSchemaValidator;
  } = {}) {
    this.provider =
      deps.provider !== undefined ? deps.provider : createConfiguredCardDesignAIProvider();
    this.promptBuilder = deps.promptBuilder ?? new CardDesignPromptBuilder();
    this.validator = deps.validator ?? new CardDesignSchemaValidator();
  }

  async generateDesign(params: {
    userId: string;
    prompt: string;
    preferences?: AIDesignPreferencesInput;
  }): Promise<ServiceResult<AIGeneratedDesignPayload>> {
    const parsed = generateAIDesignRequestSchema.safeParse({
      prompt: params.prompt,
      preferences: params.preferences,
    });
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Provide a valid design prompt.",
      );
    }

    if (!this.provider || !this.provider.isConfigured()) {
      return errResult(
        "NOT_IMPLEMENTED",
        "AI provider is not configured on the server. Add OPENAI_API_KEY or GEMINI_API_KEY to enable live AI generation, or click 'Start from Blank' to design manually.",
      );
    }

    const quota = checkAndConsumeAiGenerationQuota(params.userId);
    if (!quota.allowed) {
      return errResult(
        "RATE_LIMITED",
        `AI generation rate limit reached. Try again in ${quota.retryAfterSec} seconds.`,
      );
    }

    const systemPrompt = this.promptBuilder.buildSystemPrompt();
    const userPrompt = this.promptBuilder.buildGenerationPrompt(
      parsed.data.prompt,
      parsed.data.preferences,
    );

    try {
      const raw = await this.provider.generateStructuredDesign({
        systemPrompt,
        userPrompt,
        referenceImageUrl: parsed.data.preferences?.referenceImageUrl,
      });

      const validated = this.validator.validateRawJson(raw.rawJsonText);
      if (!validated.ok || !validated.data) {
        return errResult(
          "VALIDATION_ERROR",
          validated.error ?? "AI generated an invalid card configuration.",
        );
      }

      const finalDesign: CardDesignDocument = {
        ...validated.data,
        ...(parsed.data.preferences?.logoUrl
          ? {
              front: {
                ...validated.data.front,
                elements: validated.data.front.elements.map((el) =>
                  el.type === "company_logo" ? { ...el, assetUrl: parsed.data.preferences?.logoUrl } : el,
                ),
              },
            }
          : {}),
      };

      return okResult({
        design: finalDesign,
        provider: raw.provider,
        model: raw.model,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI generation request failed.";
      return errResult("INTERNAL_ERROR", `Unable to generate AI card design: ${msg}`);
    }
  }
}

export class CardDesignVariationService {
  private readonly provider: CardDesignAIProvider | null;
  private readonly promptBuilder: CardDesignPromptBuilder;
  private readonly validator: CardDesignSchemaValidator;

  constructor(deps: {
    provider?: CardDesignAIProvider | null;
    promptBuilder?: CardDesignPromptBuilder;
    validator?: CardDesignSchemaValidator;
  } = {}) {
    this.provider =
      deps.provider !== undefined ? deps.provider : createConfiguredCardDesignAIProvider();
    this.promptBuilder = deps.promptBuilder ?? new CardDesignPromptBuilder();
    this.validator = deps.validator ?? new CardDesignSchemaValidator();
  }

  async createVariation(params: {
    userId: string;
    baseDesign: CardDesignDocument;
    instruction?: string;
  }): Promise<ServiceResult<AIGeneratedDesignPayload>> {
    const parsed = createVariationRequestSchema.safeParse({
      baseDesign: params.baseDesign,
      instruction: params.instruction,
    });
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid base design for variation.",
      );
    }

    if (!this.provider || !this.provider.isConfigured()) {
      return errResult(
        "NOT_IMPLEMENTED",
        "AI provider is not configured on the server. Add OPENAI_API_KEY or GEMINI_API_KEY to create AI variations.",
      );
    }

    const quota = checkAndConsumeAiGenerationQuota(params.userId);
    if (!quota.allowed) {
      return errResult(
        "RATE_LIMITED",
        `AI variation rate limit reached. Try again in ${quota.retryAfterSec} seconds.`,
      );
    }

    const systemPrompt = this.promptBuilder.buildSystemPrompt();
    const userPrompt = this.promptBuilder.buildVariationPrompt(
      parsed.data.baseDesign,
      parsed.data.instruction,
    );

    try {
      const raw = await this.provider.generateStructuredDesign({
        systemPrompt,
        userPrompt,
        variationMode: true,
      });

      const validated = this.validator.validateRawJson(raw.rawJsonText);
      if (!validated.ok || !validated.data) {
        return errResult(
          "VALIDATION_ERROR",
          validated.error ?? "AI generated an invalid variation payload.",
        );
      }

      return okResult({
        design: validated.data,
        provider: raw.provider,
        model: raw.model,
        generatedAt: new Date().toISOString(),
        variationSeed: `${Date.now()}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "AI variation request failed.";
      return errResult("INTERNAL_ERROR", `Unable to create variation: ${msg}`);
    }
  }
}
