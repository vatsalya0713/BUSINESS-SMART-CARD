import "server-only";

import { buildCsvString } from "@/lib/csv";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import {
  contactQuerySchema,
  createContactSchema,
  updateContactSchema,
} from "@/lib/validations";
import type { ContactQuery, ContactService } from "@/services/contracts/contact.contract";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import type { SavedContact } from "@/types";

import { supabaseServerSessionService } from "./session.supabase";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ContactRow = Database["public"]["Tables"]["contacts"]["Row"];

function normEmail(email?: string | null): string {
  return (email ?? "").trim().toLowerCase();
}

function normPhone(phone?: string | null): string {
  return (phone ?? "").replace(/[^0-9+]/g, "");
}

function rowToContact(row: ContactRow): SavedContact {
  return {
    id: row.id,
    name: row.name,
    designation: row.designation ?? undefined,
    company: row.company_name ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    tags: row.tags ?? [],
    source: row.source,
    city: row.city ?? undefined,
    notes: row.notes ?? undefined,
    cardId: row.business_card_id ?? undefined,
    ownershipType: row.ownership_type,
    organizationId: row.organization_id ?? undefined,
    savedAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const supabaseServerContactService = {
  async list(query: ContactQuery = {}): Promise<SavedContact[]> {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return [];

    const parsed = contactQuerySchema.safeParse(query);
    const qInput = parsed.success ? parsed.data : {};

    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("contacts")
      .select("*")
      .order("created_at", { ascending: false });

    if (qInput.organizationId && UUID_REGEX.test(qInput.organizationId)) {
      dbQuery.eq("organization_id", qInput.organizationId);
    }
    if (qInput.cardId && UUID_REGEX.test(qInput.cardId)) {
      dbQuery.eq("business_card_id", qInput.cardId);
    }
    if (qInput.source && qInput.source !== "all") {
      dbQuery.eq("source", qInput.source);
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];

    let items = data.map(rowToContact);
    if (qInput.tag && qInput.tag !== "all") {
      items = items.filter((c) => c.tags.includes(qInput.tag!));
    }

    const search = qInput.search?.trim().toLowerCase();
    if (search) {
      items = items.filter(
        (c) =>
          c.name.toLowerCase().includes(search) ||
          (c.company?.toLowerCase().includes(search) ?? false) ||
          (c.email?.toLowerCase().includes(search) ?? false) ||
          (c.phone?.toLowerCase().includes(search) ?? false) ||
          (c.city?.toLowerCase().includes(search) ?? false),
      );
    }

    return items;
  },

  async listPaginated(query: ContactQuery = {}): Promise<PaginatedResult<SavedContact>> {
    const limit = Math.min(100, Math.max(1, query.limit ?? 20));
    const offset = query.cursor && /^\d+$/.test(query.cursor) ? Number.parseInt(query.cursor, 10) : 0;
    const all = await this.list(query);
    const items = all.slice(offset, offset + limit);
    const hasMore = offset + limit < all.length;
    return {
      items,
      nextCursor: hasMore ? String(offset + limit) : null,
      hasMore,
      total: all.length,
    };
  },

  async getById(id: string): Promise<SavedContact | null> {
    if (!UUID_REGEX.test(id)) return null;
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return null;

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.from("contacts").select("*").eq("id", id).maybeSingle();
    if (error || !data) return null;
    return rowToContact(data);
  },

  async findDuplicates({ email, phone, organizationId, excludeId }) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return [];

    const targetEmail = normEmail(email);
    const targetPhone = normPhone(phone);
    if (!targetEmail && targetPhone.length < 6) return [];

    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase.from("contacts").select("*");
    if (organizationId && UUID_REGEX.test(organizationId)) {
      dbQuery.eq("organization_id", organizationId);
    } else {
      dbQuery.eq("ownership_type", "individual").eq("owner_user_id", ctx.user.id);
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];

    return data
      .filter((row) => {
        if (excludeId && row.id === excludeId) return false;
        const eMatch = Boolean(targetEmail && row.email_normalized === targetEmail);
        const pMatch = Boolean(targetPhone.length >= 6 && row.phone_normalized === targetPhone);
        return eMatch || pMatch;
      })
      .map(rowToContact);
  },

  async create(input) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to save contacts.");

    const parsed = createContactSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid contact fields.");
    }

    const orgId = parsed.data.organizationId;
    const isOrg = Boolean(orgId && UUID_REGEX.test(orgId));
    if (isOrg) {
      const mem = ctx.memberships.find((m) => m.organizationId === orgId && m.status === "active");
      if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
        return errResult("FORBIDDEN", "Insufficient organization permissions to create contacts.");
      }
    }

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("contacts")
      .insert({
        ownership_type: isOrg ? "organization" : "individual",
        owner_user_id: isOrg ? null : ctx.user.id,
        organization_id: isOrg ? orgId! : null,
        business_card_id:
          parsed.data.cardId && UUID_REGEX.test(parsed.data.cardId) ? parsed.data.cardId : null,
        name: parsed.data.name,
        designation: parsed.data.designation || null,
        company_name: parsed.data.company || null,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        city: parsed.data.city || null,
        notes: parsed.data.notes || null,
        tags: parsed.data.tags ?? [],
        source: parsed.data.source ?? "manual",
      })
      .select("*")
      .single();

    if (error || !data) {
      return errResult("FORBIDDEN", "Unable to save contact record.");
    }

    return okResult(rowToContact(data));
  },

  async update(id, patch) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Contact not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const parsed = updateContactSchema.safeParse(patch);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid contact update.");
    }

    const supabase = await getSupabaseServerClient();
    const updateData: Database["public"]["Tables"]["contacts"]["Update"] = {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.designation !== undefined
        ? { designation: parsed.data.designation || null }
        : {}),
      ...(parsed.data.company !== undefined ? { company_name: parsed.data.company || null } : {}),
      ...(parsed.data.email !== undefined ? { email: parsed.data.email || null } : {}),
      ...(parsed.data.phone !== undefined ? { phone: parsed.data.phone || null } : {}),
      ...(parsed.data.city !== undefined ? { city: parsed.data.city || null } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes || null } : {}),
      ...(parsed.data.tags !== undefined ? { tags: parsed.data.tags } : {}),
      ...(parsed.data.source !== undefined ? { source: parsed.data.source } : {}),
      ...(parsed.data.cardId !== undefined
        ? {
            business_card_id:
              parsed.data.cardId && UUID_REGEX.test(parsed.data.cardId) ? parsed.data.cardId : null,
          }
        : {}),
    };

    const { data, error } = await supabase
      .from("contacts")
      .update(updateData)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error || !data) {
      return errResult("FORBIDDEN", "Contact not found or insufficient permissions.");
    }

    return okResult(rowToContact(data));
  },

  async exportCsv(query: ContactQuery = {}) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to export contacts.");

    const items = await this.list(query);
    const csv = buildCsvString([
      ["Name", "Designation", "Company", "Email", "Phone", "City", "Tags", "Source", "Saved At"],
      ...items.map((c) => [
        c.name,
        c.designation ?? "",
        c.company ?? "",
        c.email ?? "",
        c.phone ?? "",
        c.city ?? "",
        c.tags.join("; "),
        c.source,
        c.savedAt,
      ]),
    ]);
    return okResult({
      csv,
      filename: `business-smart-card-contacts-${new Date().toISOString().slice(0, 10)}.csv`,
      count: items.length,
    });
  },

  async delete(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Contact not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("contacts")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      return errResult("FORBIDDEN", "Only authorized owners or organization admins can delete contacts.");
    }
    return okResult(null);
  },

  async remove(id: string) {
    return this.delete(id);
  },
} satisfies ContactService;
