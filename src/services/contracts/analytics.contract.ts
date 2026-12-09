import type { ServiceResult } from "@/services/errors";
import type { ActivityItem, AnalyticsEventInput, AnalyticsReport, DateRange } from "@/types";

export interface AnalyticsQuery {
  range: DateRange;
  cardId?: string;
  organizationId?: string;
}

export interface AnalyticsService {
  getReport(query: DateRange | AnalyticsQuery): Promise<AnalyticsReport>;
  getRecentActivity(): Promise<ActivityItem[]>;
  trackEvent(input: AnalyticsEventInput): Promise<ServiceResult<{ tracked: boolean; demo: true }>>;
}
