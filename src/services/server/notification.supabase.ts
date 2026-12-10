import "server-only";

import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import type {
  NotificationQuery,
  NotificationService,
} from "@/services/contracts/notification.contract";
import { errResult, okResult } from "@/services/errors";
import type { NotificationRecord } from "@/types";

import { supabaseServerSessionService } from "./session.supabase";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

function rowToNotification(row: NotificationRow): NotificationRecord {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    category: row.category,
    href: row.href ?? undefined,
    read: row.read,
    createdAt: row.created_at,
  };
}

export const supabaseServerNotificationService = {
  async list(query: NotificationQuery = {}): Promise<NotificationRecord[]> {
    const user = await supabaseServerSessionService.getCurrentUser();
    if (!user) return [];

    const limit = Math.min(50, Math.max(1, query.limit ?? 15));
    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("notifications")
      .select("*")
      .eq("recipient_user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (query.scope === "admin") {
      dbQuery.eq("category", "admin");
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];
    return data.map(rowToNotification);
  },

  async listUnread(query: NotificationQuery = {}): Promise<NotificationRecord[]> {
    const user = await supabaseServerSessionService.getCurrentUser();
    if (!user) return [];

    const limit = Math.min(50, Math.max(1, query.limit ?? 10));
    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("notifications")
      .select("*")
      .eq("recipient_user_id", user.id)
      .eq("read", false)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (query.scope === "admin") {
      dbQuery.eq("category", "admin");
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];
    return data.map(rowToNotification);
  },

  async markRead(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Notification not found.");
    const user = await supabaseServerSessionService.getCurrentUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", id)
      .eq("recipient_user_id", user.id)
      .select("*")
      .maybeSingle();

    if (error || !data) {
      return errResult("NOT_FOUND", "Notification not found.");
    }
    return okResult(rowToNotification(data));
  },

  async markAllRead(query: NotificationQuery = {}) {
    const user = await supabaseServerSessionService.getCurrentUser();
    if (!user) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("notifications")
      .update({ read: true })
      .eq("recipient_user_id", user.id)
      .eq("read", false);

    if (query.scope === "admin") {
      dbQuery.eq("category", "admin");
    }

    const { data, error } = await dbQuery.select("id");
    if (error) {
      return errResult("INTERNAL_ERROR", "Unable to update notifications.");
    }
    return okResult({ updatedCount: (data ?? []).length });
  },
} satisfies NotificationService;
