import { buildMockAnalyticsReport, MOCK_ACTIVITY } from "@/mocks/analytics";
import { errResult, okResult } from "@/services/errors";
import type { AnalyticsEventInput } from "@/types";

import type { AnalyticsQuery, AnalyticsService } from "../contracts/analytics.contract";

const eventBuffer: AnalyticsEventInput[] = [];

export const mockAnalyticsService = {
  async getReport(query) {
    const range = "range" in query ? (query as AnalyticsQuery).range : query;
    return structuredClone(buildMockAnalyticsReport(range));
  },

  async getRecentActivity() {
    return structuredClone(MOCK_ACTIVITY);
  },

  async trackEvent(input) {
    if (!input.cardId.trim()) {
      return errResult("VALIDATION_ERROR", "cardId is required to record an analytics event.");
    }
    eventBuffer.push({
      ...input,
      occurredAt: input.occurredAt ?? new Date().toISOString(),
    });
    if (eventBuffer.length > 200) eventBuffer.shift();
    return okResult({ tracked: true as const, demo: true as const });
  },
} satisfies AnalyticsService;
