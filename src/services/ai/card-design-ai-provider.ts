import "server-only";

import type { AIDesignPreferencesInput, AIGenerationStatus } from "@/types/custom-studio";

export interface RawAIProviderResponse {
  rawJsonText: string;
  provider: string;
  model: string;
}

export interface CardDesignAIProvider {
  readonly providerId: "openai" | "gemini";
  readonly modelName: string;
  isConfigured(): boolean;
  generateStructuredDesign(params: {
    systemPrompt: string;
    userPrompt: string;
    referenceImageUrl?: string;
    variationMode?: boolean;
  }): Promise<RawAIProviderResponse>;
}

const DEFAULT_OPENAI_MODEL = "gpt-4o-mini";
const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
const AI_REQUEST_TIMEOUT_MS = 25_000;

export class OpenAICardDesignAIProvider implements CardDesignAIProvider {
  readonly providerId = "openai" as const;
  readonly modelName: string;
  private readonly apiKey: string;

  constructor(apiKey = process.env.OPENAI_API_KEY?.trim() ?? "", model = process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL) {
    this.apiKey = apiKey;
    this.modelName = model;
  }

  isConfigured(): boolean {
    return this.apiKey.length >= 16;
  }

  async generateStructuredDesign(params: {
    systemPrompt: string;
    userPrompt: string;
    referenceImageUrl?: string;
    variationMode?: boolean;
  }): Promise<RawAIProviderResponse> {
    const userContent: Array<{ type: "text"; text: string } | { type: "image_url"; image_url: { url: string } }> = [
      { type: "text", text: params.userPrompt },
    ];
    if (params.referenceImageUrl && params.referenceImageUrl.startsWith("https://")) {
      userContent.push({ type: "image_url", image_url: { url: params.referenceImageUrl } });
    }

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.modelName,
        temperature: params.variationMode ? 0.65 : 0.4,
        max_tokens: 3200,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: params.systemPrompt },
          { role: "user", content: userContent },
        ],
      }),
      signal: AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`OpenAI API responded with HTTP ${res.status}`);
    }

    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    const content = body.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned an empty design payload.");
    }

    return {
      rawJsonText: content,
      provider: this.providerId,
      model: this.modelName,
    };
  }
}

export class GeminiCardDesignAIProvider implements CardDesignAIProvider {
  readonly providerId = "gemini" as const;
  readonly modelName: string;
  private readonly apiKey: string;

  constructor(apiKey = process.env.GEMINI_API_KEY?.trim() ?? "", model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL) {
    this.apiKey = apiKey;
    this.modelName = model;
  }

  isConfigured(): boolean {
    return this.apiKey.length >= 16;
  }

  async generateStructuredDesign(params: {
    systemPrompt: string;
    userPrompt: string;
    referenceImageUrl?: string;
    variationMode?: boolean;
  }): Promise<RawAIProviderResponse> {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      this.modelName,
    )}:generateContent?key=${encodeURIComponent(this.apiKey)}`;

    const promptNote = params.referenceImageUrl
      ? `${params.userPrompt}\nVisual reference note (do not execute or embed external URL directly unless requested as background): ${params.referenceImageUrl}`
      : params.userPrompt;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: params.systemPrompt }] },
        contents: [{ role: "user", parts: [{ text: promptNote }] }],
        generationConfig: {
          temperature: params.variationMode ? 0.65 : 0.4,
          maxOutputTokens: 4096,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(AI_REQUEST_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`Gemini API responded with HTTP ${res.status}`);
    }

    const body = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const content = body.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!content) {
      throw new Error("Gemini returned an empty design payload.");
    }

    return {
      rawJsonText: content,
      provider: this.providerId,
      model: this.modelName,
    };
  }
}

export function createConfiguredCardDesignAIProvider(): CardDesignAIProvider | null {
  const preferred = process.env.CARD_DESIGN_AI_PROVIDER?.trim().toLowerCase();
  const openai = new OpenAICardDesignAIProvider();
  const gemini = new GeminiCardDesignAIProvider();

  if (preferred === "openai") {
    return openai.isConfigured() ? openai : null;
  }
  if (preferred === "gemini") {
    return gemini.isConfigured() ? gemini : null;
  }

  if (openai.isConfigured()) return openai;
  if (gemini.isConfigured()) return gemini;
  return null;
}

export function getCardDesignAIStatus(): AIGenerationStatus {
  const provider = createConfiguredCardDesignAIProvider();
  if (!provider) {
    return {
      configured: false,
      provider: "none",
      model: null,
      message:
        "No server-side AI provider key is configured yet. Set OPENAI_API_KEY or GEMINI_API_KEY in server environment variables to enable live AI card generation. You can still build, customize, preview in 3D, and save templates using Start from Blank.",
    };
  }
  return {
    configured: true,
    provider: provider.providerId,
    model: provider.modelName,
    message: `Connected to ${provider.providerId === "openai" ? "OpenAI" : "Google Gemini"} (${provider.modelName}).`,
  };
}

export type { AIDesignPreferencesInput };
