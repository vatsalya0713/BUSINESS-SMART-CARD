import { cardDesignDocumentSchema } from "@/lib/validations/custom-studio.schema";
import { errResult, okResult, type ServiceResult } from "@/services/errors";
import {
  CARD_DESIGN_SCHEMA_VERSION,
  MAX_DESIGN_JSON_BYTES,
  type CardDesignDocument,
} from "@/types/custom-studio";

function stripJsonCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced?.[1]) return fenced[1].trim();
  return trimmed;
}

export class CardDesignSchemaValidator {
  validateRawJson(rawText: string): ServiceResult<CardDesignDocument> {
    if (!rawText || typeof rawText !== "string") {
      return errResult("VALIDATION_ERROR", "AI provider returned an empty response.");
    }

    if (Buffer.byteLength(rawText, "utf8") > MAX_DESIGN_JSON_BYTES) {
      return errResult("VALIDATION_ERROR", "AI design output exceeded the maximum allowed payload size.");
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(stripJsonCodeFences(rawText));
    } catch {
      return errResult("VALIDATION_ERROR", "AI provider output was not valid JSON.");
    }

    if (!parsedJson || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
      return errResult("VALIDATION_ERROR", "AI design output must be a structured JSON object.");
    }

    // Ensure schemaVersion is explicitly checked via strict Zod validation
    const obj = parsedJson as Record<string, unknown>;
    if (obj.schemaVersion === undefined) {
      return errResult(
        "VALIDATION_ERROR",
        `Design configuration is missing schemaVersion (${CARD_DESIGN_SCHEMA_VERSION}).`,
      );
    }

    const result = cardDesignDocumentSchema.safeParse(obj);
    if (!result.success) {
      const issue = result.error.issues[0];
      const fieldPath = issue?.path.join(".") || "designConfig";
      return errResult(
        "VALIDATION_ERROR",
        `Invalid design configuration at "${fieldPath}": ${issue?.message ?? "validation failed"}`,
      );
    }

    return okResult(result.data);
  }
}
