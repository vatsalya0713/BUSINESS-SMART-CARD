import { buildMockAnalyticsReport, MOCK_ACTIVITY } from "@/mocks/analytics";
import type { AnalyticsService } from "../contracts";

export const mockAnalyticsService: AnalyticsService = {
  async getReport(range) {
    return structuredClone(buildMockAnalyticsReport(range));
  },
  async getRecentActivity() {
    return structuredClone(MOCK_ACTIVITY);
  },
};
