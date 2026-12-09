import type { ServiceResult } from "@/services/errors";
import type { NotificationRecord } from "@/types";

export interface NotificationQuery {
  scope?: "dashboard" | "admin";
  limit?: number;
}

export interface NotificationService {
  listUnread(query?: NotificationQuery): Promise<NotificationRecord[]>;
  list(query?: NotificationQuery): Promise<NotificationRecord[]>;
  markRead(id: string): Promise<ServiceResult<NotificationRecord>>;
  markAllRead(query?: NotificationQuery): Promise<ServiceResult<{ updatedCount: number }>>;
}
