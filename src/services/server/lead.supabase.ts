import "server-only";

import { createHash } from "node:crypto";
import { headers } from "next/headers";

import { buildCsvString } from "@/lib/csv";
import { checkRateLimitAsync } from "@/lib/server-only/rate-limit";
import { getSupabasePublicClient, getSupabaseServerClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/types";
import {
  createManualLeadSchema,
  enquiryInputSchema,
  followupStatusSchema,
  leadNoteInputSchema,
  leadPrioritySchema,
  leadQuerySchema,
  scheduleFollowupSchema,
  updateLeadStatusSchema,
} from "@/lib/validations";
import type {
  EnquiryService,
  LeadQuery,
  LeadService,
} from "@/services/contracts/lead.contract";
import { errResult, okResult, type PaginatedResult } from "@/services/errors";
import type {
  Lead,
  LeadActivity,
  LeadFollowup,
  LeadNote,
  LeadPriority,
} from "@/types";

import { supabaseServerContactService } from "./contact.supabase";
import { supabaseServerSessionService } from "./session.supabase";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_ENQUIRY_PAYLOAD_BYTES = 8192;

const PRIORITY_WEIGHT: Record<LeadPriority, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

type LeadRow = Database["public"]["Tables"]["leads"]["Row"];
type LeadNoteRow = Database["public"]["Tables"]["lead_notes"]["Row"];
type LeadActivityRow = Database["public"]["Tables"]["lead_activities"]["Row"];
type LeadFollowupRow = Database["public"]["Tables"]["lead_followups"]["Row"];

async function resolveClientIpForRateLimit(): Promise<string> {
  try {
    const hdrs = await headers();
    const xff = hdrs.get("x-forwarded-for");
    if (xff) {
      const first = xff.split(",")[0]?.trim();
      if (first) return first.slice(0, 64);
    }
    const realIp = hdrs.get("x-real-ip");
    if (realIp) return realIp.trim().slice(0, 64);
  } catch {
    // Non-request execution (e.g., direct service unit tests)
  }
  return "direct";
}

function computeEnquiryDedupeHash(args: {
  cardSlug: string;
  email?: string;
  phone?: string;
  name: string;
  message: string;
}): string {
  const actorToken = (args.email || args.phone || args.name).trim().toLowerCase();
  const payload = `${args.cardSlug.trim().toLowerCase()}|${actorToken}|${args.message.trim().toLowerCase()}`;
  return createHash("sha256").update(payload).digest("hex");
}

function mapFollowupRow(
  row: LeadFollowupRow,
  memberNamesById: Map<string, string>,
): LeadFollowup {
  return {
    id: row.id,
    leadId: row.lead_id,
    assignedMemberId: row.assigned_member_id ?? undefined,
    assignedMemberName: row.assigned_member_id
      ? memberNamesById.get(row.assigned_member_id)
      : undefined,
    scheduledAt: row.scheduled_at,
    status: row.status,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapActivityRow(row: LeadActivityRow): LeadActivity {
  return {
    id: row.id,
    leadId: row.lead_id,
    activityType: row.activity_type,
    description: row.description,
    metadata:
      row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : undefined,
    performedBy: row.performed_by ?? undefined,
    performedByName: row.performed_by_name ?? undefined,
    createdAt: row.created_at,
  };
}

function mapNoteRow(row: LeadNoteRow): LeadNote {
  return {
    id: row.id,
    body: row.note,
    author: row.author_name,
    createdAt: row.created_at,
  };
}

async function hydrateLeads(
  supabase: Awaited<ReturnType<typeof getSupabaseServerClient>>,
  rows: LeadRow[],
): Promise<Lead[]> {
  if (rows.length === 0) return [];

  const leadIds = rows.map((r) => r.id);
  const cardIds = Array.from(new Set(rows.map((r) => r.business_card_id)));
  const memberIds = Array.from(
    new Set(rows.map((r) => r.assigned_member_id).filter((id): id is string => Boolean(id))),
  );

  const [cardsRes, notesRes, activitiesRes, followupsRes] = await Promise.all([
    supabase.from("business_cards").select("id, name, slug").in("id", cardIds),
    supabase
      .from("lead_notes")
      .select("*")
      .in("lead_id", leadIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("lead_activities")
      .select("*")
      .in("lead_id", leadIds)
      .order("created_at", { ascending: false }),
    supabase
      .from("lead_followups")
      .select("*")
      .in("lead_id", leadIds)
      .order("scheduled_at", { ascending: true }),
  ]);

  const cardById = new Map((cardsRes.data ?? []).map((c) => [c.id, c]));

  const followupMemberIds = Array.from(
    new Set(
      (followupsRes.data ?? [])
        .map((f) => f.assigned_member_id)
        .filter((id): id is string => Boolean(id)),
    ),
  );
  const allMemberIds = Array.from(new Set([...memberIds, ...followupMemberIds]));

  const memberNamesById = new Map<string, string>();
  if (allMemberIds.length > 0) {
    const { data: mems } = await supabase
      .from("organization_memberships")
      .select("id, user_id")
      .in("id", allMemberIds);
    const uids = Array.from(new Set((mems ?? []).map((m) => m.user_id)));
    if (uids.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .in("id", uids);
      const profileByUid = new Map(
        (profiles ?? []).map((p) => [p.id, p.full_name || p.email || "Team Member"]),
      );
      for (const mem of mems ?? []) {
        memberNamesById.set(mem.id, profileByUid.get(mem.user_id) ?? "Team Member");
      }
    }
  }

  const notesByLead = new Map<string, LeadNote[]>();
  for (const n of notesRes.data ?? []) {
    const list = notesByLead.get(n.lead_id) ?? [];
    list.push(mapNoteRow(n));
    notesByLead.set(n.lead_id, list);
  }

  const actsByLead = new Map<string, LeadActivity[]>();
  for (const a of activitiesRes.data ?? []) {
    const list = actsByLead.get(a.lead_id) ?? [];
    list.push(mapActivityRow(a));
    actsByLead.set(a.lead_id, list);
  }

  const followupsByLead = new Map<string, LeadFollowup[]>();
  for (const f of followupsRes.data ?? []) {
    const list = followupsByLead.get(f.lead_id) ?? [];
    list.push(mapFollowupRow(f, memberNamesById));
    followupsByLead.set(f.lead_id, list);
  }

  return rows.map((row) => {
    const cardMeta = cardById.get(row.business_card_id);
    return {
      id: row.id,
      cardId: row.business_card_id,
      cardName: cardMeta?.name,
      cardSlug: cardMeta?.slug,
      ownershipType: row.ownership_type,
      organizationId: row.organization_id ?? undefined,
      contactId: row.contact_id ?? undefined,
      name: row.name,
      email: row.email ?? undefined,
      phone: row.phone ?? undefined,
      company: row.company_name ?? undefined,
      subject: row.subject ?? undefined,
      message: row.message,
      preferredContactMethod: row.preferred_contact_method ?? undefined,
      consentGiven: row.consent_given,
      status: row.status,
      priority: row.priority,
      source: row.source,
      assignedMemberId: row.assigned_member_id ?? undefined,
      assignedMemberName: row.assigned_member_id
        ? memberNamesById.get(row.assigned_member_id)
        : undefined,
      nextFollowUpAt: row.next_follow_up_at ?? undefined,
      convertedAt: row.converted_at ?? undefined,
      lostReason: row.lost_reason ?? undefined,
      notes: notesByLead.get(row.id) ?? [],
      activities: actsByLead.get(row.id) ?? [],
      followups: followupsByLead.get(row.id) ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });
}

async function syncNextFollowupOnLead(
  supabase: Awaited<ReturnType<typeof getSupabaseServerClient>>,
  leadId: string,
) {
  const { data: pending } = await supabase
    .from("lead_followups")
    .select("scheduled_at")
    .eq("lead_id", leadId)
    .eq("status", "pending")
    .order("scheduled_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  await supabase
    .from("leads")
    .update({ next_follow_up_at: pending?.scheduled_at ?? null })
    .eq("id", leadId);
}

export const supabaseServerEnquiryService = {
  async submit(input) {
    try {
      const payloadBytes = Buffer.byteLength(JSON.stringify(input ?? {}), "utf8");
      if (payloadBytes > MAX_ENQUIRY_PAYLOAD_BYTES) {
        return errResult("VALIDATION_ERROR", "Enquiry payload exceeds the maximum allowed size.");
      }
    } catch {
      return errResult("VALIDATION_ERROR", "Malformed enquiry request.");
    }

    if (input?.websiteHoneypot && input.websiteHoneypot.trim().length > 0) {
      return errResult("VALIDATION_ERROR", "Unable to verify enquiry submission.");
    }

    const parsed = enquiryInputSchema.safeParse(input);
    if (!parsed.success) {
      return errResult(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Please review your enquiry details.",
      );
    }

    if (parsed.data.consent === false) {
      return errResult("VALIDATION_ERROR", "Please provide consent before submitting your enquiry.");
    }

    const clientIp = await resolveClientIpForRateLimit();
    const ipLimit = await checkRateLimitAsync(`enq:ip:${clientIp}:${parsed.data.cardSlug}`, 5, 60_000);
    if (!ipLimit.allowed) {
      return errResult(
        "RATE_LIMITED",
        `Too many enquiries submitted. Please retry in ${ipLimit.retryAfterSeconds}s.`,
      );
    }

    const slugLimit = await checkRateLimitAsync(`enq:slug:${parsed.data.cardSlug}`, 15, 60_000);
    if (!slugLimit.allowed) {
      return errResult(
        "RATE_LIMITED",
        `Enquiry limit reached for this card. Please retry in ${slugLimit.retryAfterSeconds}s.`,
      );
    }

    const dedupeHash = computeEnquiryDedupeHash({
      cardSlug: parsed.data.cardSlug,
      email: parsed.data.email,
      phone: parsed.data.phone,
      name: parsed.data.name,
      message: parsed.data.message,
    });

    const supabase = getSupabasePublicClient();
    const { data, error } = await supabase.rpc("submit_public_card_enquiry", {
      p_card_slug: parsed.data.cardSlug,
      p_name: parsed.data.name,
      p_email: parsed.data.email || null,
      p_phone: parsed.data.phone || null,
      p_company_name: parsed.data.company || null,
      p_subject: parsed.data.subject || null,
      p_message: parsed.data.message,
      p_preferred_contact_method: parsed.data.preferredContactMethod || null,
      p_consent_given: parsed.data.consent ?? true,
      p_source: parsed.data.source ?? "public_website",
      p_dedupe_hash: dedupeHash,
    });

    if (error) {
      if (error.code === "23505") {
        return errResult(
          "CONFLICT",
          "We already received a matching enquiry recently. Please wait a few minutes before resending.",
        );
      }
      if (error.code === "P0002") {
        return errResult(
          "NOT_FOUND",
          "This digital business card is currently unavailable or not accepting enquiries.",
        );
      }
      if (error.code === "23514") {
        return errResult("VALIDATION_ERROR", error.message || "Invalid enquiry details.");
      }
      return errResult("INTERNAL_ERROR", "Unable to submit enquiry right now.");
    }

    const row = Array.isArray(data) ? data[0] : data;
    if (!row?.lead_id) {
      return errResult("INTERNAL_ERROR", "Enquiry could not be confirmed.");
    }

    return okResult({ id: row.lead_id, createdAt: row.created_at });
  },
} satisfies EnquiryService;

export const supabaseServerLeadService = {
  async list(query: LeadQuery = {}): Promise<Lead[]> {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return [];

    const parsedQuery = leadQuerySchema.safeParse(query);
    const qInput = parsedQuery.success ? parsedQuery.data : {};

    const supabase = await getSupabaseServerClient();
    const dbQuery = supabase
      .from("leads")
      .select("*")
      .order("created_at", { ascending: qInput.sortBy === "oldest" });

    if (qInput.organizationId && UUID_REGEX.test(qInput.organizationId)) {
      dbQuery.eq("organization_id", qInput.organizationId);
    }
    if (qInput.cardId && qInput.cardId !== "all" && UUID_REGEX.test(qInput.cardId)) {
      dbQuery.eq("business_card_id", qInput.cardId);
    }
    if (qInput.status && qInput.status !== "all") {
      dbQuery.eq("status", qInput.status);
    }
    if (qInput.priority && qInput.priority !== "all") {
      dbQuery.eq("priority", qInput.priority);
    }
    if (qInput.source && qInput.source !== "all") {
      dbQuery.eq("source", qInput.source);
    }
    if (qInput.assignedMemberId && UUID_REGEX.test(qInput.assignedMemberId)) {
      dbQuery.eq("assigned_member_id", qInput.assignedMemberId);
    }
    if (qInput.dateFrom) {
      dbQuery.gte("created_at", qInput.dateFrom);
    }
    if (qInput.dateTo) {
      dbQuery.lte("created_at", `${qInput.dateTo}T23:59:59.999Z`);
    }
    if (qInput.onlyPendingFollowups) {
      dbQuery.not("next_follow_up_at", "is", null);
    }

    const { data, error } = await dbQuery;
    if (error || !data) return [];

    let hydrated = await hydrateLeads(supabase, data);

    const search = qInput.search?.trim().toLowerCase();
    if (search) {
      hydrated = hydrated.filter(
        (l) =>
          l.name.toLowerCase().includes(search) ||
          (l.email?.toLowerCase().includes(search) ?? false) ||
          (l.phone?.toLowerCase().includes(search) ?? false) ||
          (l.company?.toLowerCase().includes(search) ?? false) ||
          (l.subject?.toLowerCase().includes(search) ?? false) ||
          (l.cardName?.toLowerCase().includes(search) ?? false) ||
          l.message.toLowerCase().includes(search),
      );
    }

    if (qInput.sortBy === "priority") {
      hydrated.sort((a, b) => (PRIORITY_WEIGHT[b.priority] ?? 2) - (PRIORITY_WEIGHT[a.priority] ?? 2));
    } else if (qInput.sortBy === "next_followup") {
      hydrated.sort((a, b) => {
        if (!a.nextFollowUpAt && !b.nextFollowUpAt) return b.createdAt.localeCompare(a.createdAt);
        if (!a.nextFollowUpAt) return 1;
        if (!b.nextFollowUpAt) return -1;
        return a.nextFollowUpAt.localeCompare(b.nextFollowUpAt);
      });
    }

    return hydrated;
  },

  async listPaginated(query: LeadQuery = {}): Promise<PaginatedResult<Lead>> {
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

  async getById(id: string): Promise<Lead | null> {
    if (!UUID_REGEX.test(id)) return null;
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return null;

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
    if (error || !data) return null;

    const [hydrated] = await hydrateLeads(supabase, [data]);
    return hydrated ?? null;
  },

  async createManual(input) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to add leads.");

    const parsed = createManualLeadSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid lead fields.");
    }

    const supabase = await getSupabaseServerClient();
    const { data: card, error: cardErr } = await supabase
      .from("business_cards")
      .select("id, ownership_type, owner_user_id, organization_id, assigned_member_id, name")
      .eq("id", parsed.data.cardId)
      .maybeSingle();

    if (cardErr || !card) {
      return errResult("NOT_FOUND", "Selected business card was not found or is inaccessible.");
    }

    if (card.ownership_type === "organization") {
      const mem = ctx.memberships.find(
        (m) => m.organizationId === card.organization_id && m.status === "active",
      );
      if (!mem || !["owner", "admin", "manager", "editor"].includes(mem.role)) {
        return errResult("FORBIDDEN", "Insufficient organization permissions to log leads on this card.");
      }
    } else if (card.owner_user_id !== ctx.user.id) {
      return errResult("FORBIDDEN", "Only the card owner can log manual leads.");
    }

    const { data: inserted, error: insErr } = await supabase
      .from("leads")
      .insert({
        business_card_id: card.id,
        ownership_type: card.ownership_type,
        owner_user_id: card.ownership_type === "individual" ? ctx.user.id : null,
        organization_id: card.ownership_type === "organization" ? card.organization_id : null,
        assigned_member_id: card.ownership_type === "organization" ? card.assigned_member_id : null,
        name: parsed.data.name,
        email: parsed.data.email || null,
        phone: parsed.data.phone || null,
        company_name: parsed.data.company || null,
        subject: parsed.data.subject || null,
        message: parsed.data.message,
        preferred_contact_method: parsed.data.preferredContactMethod || null,
        consent_given: true,
        source: parsed.data.source,
        status: "new",
        priority: parsed.data.priority,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      return errResult("FORBIDDEN", "Unable to create lead record.");
    }

    await supabase.from("lead_activities").insert({
      lead_id: inserted.id,
      activity_type: "lead_created",
      description: `Manual lead added for ${card.name}`,
      metadata: { source: parsed.data.source } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    const loaded = await this.getById(inserted.id);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Lead saved, but reload failed.");
  },

  async updateStatus(id: string, status: Lead["status"], options?: { lostReason?: string }) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const parsed = updateLeadStatusSchema.safeParse({ status, lostReason: options?.lostReason });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid status.");
    }

    const supabase = await getSupabaseServerClient();
    const { data: current } = await supabase.from("leads").select("*").eq("id", id).maybeSingle();
    if (!current) return errResult("NOT_FOUND", "Lead not found.");

    const updatePayload: Database["public"]["Tables"]["leads"]["Update"] = {
      status: parsed.data.status,
      ...(parsed.data.status === "converted" ? { converted_at: new Date().toISOString() } : {}),
      ...(parsed.data.status === "lost" && parsed.data.lostReason !== undefined
        ? { lost_reason: parsed.data.lostReason || null }
        : {}),
    };

    const { data: updated, error } = await supabase
      .from("leads")
      .update(updatePayload)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error || !updated) {
      return errResult("FORBIDDEN", "Insufficient permissions to update this lead.");
    }

    const activityType = parsed.data.status === "lost" ? "marked_lost" : "status_changed";
    const desc =
      parsed.data.status === "lost" && parsed.data.lostReason
        ? `Marked lost (${parsed.data.lostReason})`
        : `Status updated from ${current.status} to ${parsed.data.status}`;

    await supabase.from("lead_activities").insert({
      lead_id: id,
      activity_type: activityType,
      description: desc,
      metadata: { from: current.status, to: parsed.data.status, lostReason: parsed.data.lostReason ?? null } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    if (updated.ownership_type === "organization" && updated.assigned_member_id) {
      const { data: mem } = await supabase
        .from("organization_memberships")
        .select("user_id")
        .eq("id", updated.assigned_member_id)
        .maybeSingle();
      if (mem && mem.user_id !== ctx.user.id) {
        await supabase.from("notifications").insert({
          recipient_user_id: mem.user_id,
          organization_id: updated.organization_id,
          lead_id: id,
          title: `Lead status updated: ${updated.name}`,
          body: desc,
          category: "lead",
          href: `/dashboard/leads/${id}`,
        });
      }
    }

    const loaded = await this.getById(id);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Lead updated, but reload failed.");
  },

  async updatePriority(id, priority) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const parsed = leadPrioritySchema.safeParse(priority);
    if (!parsed.success) return errResult("VALIDATION_ERROR", "Invalid lead priority.");

    const supabase = await getSupabaseServerClient();
    const { data: current } = await supabase.from("leads").select("priority").eq("id", id).maybeSingle();
    if (!current) return errResult("NOT_FOUND", "Lead not found.");

    const { data: updated, error } = await supabase
      .from("leads")
      .update({ priority: parsed.data })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error || !updated) {
      return errResult("FORBIDDEN", "Insufficient permissions to update priority.");
    }

    await supabase.from("lead_activities").insert({
      lead_id: id,
      activity_type: "priority_changed",
      description: `Priority changed from ${current.priority} to ${parsed.data}`,
      metadata: { from: current.priority, to: parsed.data } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    const loaded = await this.getById(id);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Unable to reload lead.");
  },

  async addNote(id, input) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to add internal lead notes.");

    const rawBody = typeof input === "string" ? input : input.body;
    const parsed = leadNoteInputSchema.safeParse({ body: rawBody });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Note cannot be empty.");
    }

    const supabase = await getSupabaseServerClient();
    const { data: noteRow, error } = await supabase
      .from("lead_notes")
      .insert({
        lead_id: id,
        author_user_id: ctx.user.id,
        author_name: ctx.user.name || ctx.user.email,
        note: parsed.data.body,
      })
      .select("id")
      .maybeSingle();

    if (error || !noteRow) {
      return errResult("FORBIDDEN", "Unable to add note to this lead.");
    }

    await supabase.from("lead_activities").insert({
      lead_id: id,
      activity_type: "note_added",
      description: `Added note: "${parsed.data.body.slice(0, 80)}"`,
      metadata: { noteId: noteRow.id } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    const loaded = await this.getById(id);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Note saved, but reload failed.");
  },

  async assign(id, memberId) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    if (memberId !== null && !UUID_REGEX.test(memberId)) {
      return errResult("VALIDATION_ERROR", "Invalid organization member selected.");
    }

    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const { data: lead } = await supabase
      .from("leads")
      .select("id, name, ownership_type, organization_id")
      .eq("id", id)
      .maybeSingle();

    if (!lead) return errResult("NOT_FOUND", "Lead not found.");
    if (lead.ownership_type !== "organization" || !lead.organization_id) {
      return errResult("FORBIDDEN", "Only organization-owned leads can be assigned to team members.");
    }

    const callerMem = ctx.memberships.find(
      (m) => m.organizationId === lead.organization_id && m.status === "active",
    );
    if (!callerMem || !["owner", "admin", "manager"].includes(callerMem.role)) {
      return errResult("FORBIDDEN", "Only organization owners, admins, or managers can assign leads.");
    }

    let assigneeUserId: string | null = null;
    let assigneeName = "Unassigned";

    if (memberId) {
      const { data: targetMem } = await supabase
        .from("organization_memberships")
        .select("id, organization_id, user_id, status")
        .eq("id", memberId)
        .eq("organization_id", lead.organization_id)
        .eq("status", "active")
        .maybeSingle();

      if (!targetMem) {
        return errResult("FORBIDDEN", "Assignee must be an active member of the same organization.");
      }

      assigneeUserId = targetMem.user_id;
      const { data: prof } = await supabase
        .from("profiles")
        .select("full_name, email")
        .eq("id", targetMem.user_id)
        .maybeSingle();
      assigneeName = prof?.full_name || prof?.email || "Team Member";
    }

    const { error: updErr } = await supabase
      .from("leads")
      .update({ assigned_member_id: memberId })
      .eq("id", id);

    if (updErr) {
      return errResult("FORBIDDEN", "Unable to assign lead.");
    }

    const desc = memberId ? `Assigned lead to ${assigneeName}` : "Unassigned lead";
    await supabase.from("lead_activities").insert({
      lead_id: id,
      activity_type: "assigned",
      description: desc,
      metadata: { assignedMemberId: memberId } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    if (assigneeUserId) {
      await supabase.from("notifications").insert({
        recipient_user_id: assigneeUserId,
        organization_id: lead.organization_id,
        lead_id: id,
        title: `Lead assigned to you: ${lead.name}`,
        body: `${ctx.user.name} assigned ${lead.name} to you for follow-up.`,
        category: "lead",
        href: `/dashboard/leads/${id}`,
      });
    }

    const loaded = await this.getById(id);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Lead assigned, but reload failed.");
  },

  async scheduleFollowup(id, input) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const parsed = scheduleFollowupSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid follow-up details.");
    }

    const supabase = await getSupabaseServerClient();
    const { data: lead } = await supabase
      .from("leads")
      .select("id, name, ownership_type, organization_id, owner_user_id, assigned_member_id")
      .eq("id", id)
      .maybeSingle();
    if (!lead) return errResult("NOT_FOUND", "Lead not found.");

    const scheduledIso = new Date(parsed.data.scheduledAt).toISOString();
    const effectiveMemberId =
      lead.ownership_type === "organization"
        ? (parsed.data.assignedMemberId ?? lead.assigned_member_id ?? null)
        : null;

    const { data: fuRow, error } = await supabase
      .from("lead_followups")
      .insert({
        lead_id: id,
        assigned_member_id: effectiveMemberId,
        scheduled_at: scheduledIso,
        status: "pending",
        notes: parsed.data.notes || null,
        created_by: ctx.user.id,
      })
      .select("id")
      .maybeSingle();

    if (error || !fuRow) {
      return errResult("FORBIDDEN", "Insufficient permissions to schedule follow-ups.");
    }

    await syncNextFollowupOnLead(supabase, id);

    await supabase.from("lead_activities").insert({
      lead_id: id,
      activity_type: "followup_scheduled",
      description: `Follow-up scheduled for ${scheduledIso}`,
      metadata: { followupId: fuRow.id, scheduledAt: scheduledIso } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    // Notify assignee (or individual owner) cleanly via in-app notification
    let recipientUid: string | null = lead.owner_user_id;
    if (lead.ownership_type === "organization") {
      if (effectiveMemberId) {
        const { data: mem } = await supabase
          .from("organization_memberships")
          .select("user_id")
          .eq("id", effectiveMemberId)
          .maybeSingle();
        recipientUid = mem?.user_id ?? ctx.user.id;
      } else {
        recipientUid = ctx.user.id;
      }
    }
    if (recipientUid) {
      await supabase.from("notifications").insert({
        recipient_user_id: recipientUid,
        organization_id: lead.organization_id,
        lead_id: id,
        title: `Follow-up scheduled: ${lead.name}`,
        body: parsed.data.notes
          ? `${parsed.data.notes} (${scheduledIso})`
          : `Follow-up scheduled for ${scheduledIso}`,
        category: "lead",
        href: `/dashboard/leads/${id}`,
      });
    }

    const loaded = await this.getById(id);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Follow-up saved, but reload failed.");
  },

  async updateFollowupStatus(leadId, followupId, status) {
    if (!UUID_REGEX.test(leadId) || !UUID_REGEX.test(followupId)) {
      return errResult("NOT_FOUND", "Follow-up record not found.");
    }
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const parsed = followupStatusSchema.safeParse(status);
    if (!parsed.success) return errResult("VALIDATION_ERROR", "Invalid follow-up status.");

    const supabase = await getSupabaseServerClient();
    const { data: updated, error } = await supabase
      .from("lead_followups")
      .update({ status: parsed.data })
      .eq("id", followupId)
      .eq("lead_id", leadId)
      .select("id")
      .maybeSingle();

    if (error || !updated) {
      return errResult("FORBIDDEN", "Unable to update follow-up status.");
    }

    await syncNextFollowupOnLead(supabase, leadId);

    if (parsed.data === "completed") {
      await supabase.from("lead_activities").insert({
        lead_id: leadId,
        activity_type: "followup_completed",
        description: "Completed scheduled follow-up",
        metadata: { followupId } as Json,
        performed_by: ctx.user.id,
        performed_by_name: ctx.user.name,
      });
    }

    const loaded = await this.getById(leadId);
    return loaded ? okResult(loaded) : errResult("INTERNAL_ERROR", "Unable to reload lead.");
  },

  async convertToContact(id: string, options?: { existingContactId?: string; forceCreateNew?: boolean }) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const lead = await this.getById(id);
    if (!lead) return errResult("NOT_FOUND", "Lead not found.");

    let linkedContact = null;
    if (options?.existingContactId) {
      if (!UUID_REGEX.test(options.existingContactId)) {
        return errResult("VALIDATION_ERROR", "Invalid existing contact selected.");
      }
      const existing = await supabaseServerContactService.getById(options.existingContactId);
      if (!existing) {
        return errResult("NOT_FOUND", "Existing contact not found or inaccessible.");
      }
      if (
        (lead.ownershipType === "organization" && existing.organizationId !== lead.organizationId) ||
        (lead.ownershipType === "individual" && existing.ownershipType === "organization")
      ) {
        return errResult("FORBIDDEN", "Cannot link a contact across different workspaces.");
      }
      linkedContact = existing;
    } else {
      const duplicates = await supabaseServerContactService.findDuplicates({
        email: lead.email,
        phone: lead.phone,
        organizationId: lead.organizationId,
      });
      if (duplicates.length > 0 && !options?.forceCreateNew) {
        return errResult(
          "CONFLICT",
          "A matching contact with the same normalized email or phone already exists. Link the existing contact or confirm creating a new contact.",
        );
      }
      const createdRes = await supabaseServerContactService.create({
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        tags: ["Converted Lead"],
        source: "lead",
        notes: lead.subject ? `${lead.subject}: ${lead.message}` : lead.message,
        cardId: lead.cardId,
        organizationId: lead.organizationId,
      });
      if (!createdRes.ok || !createdRes.data) {
        return errResult(
          createdRes.errorCode ?? "INTERNAL_ERROR",
          createdRes.error ?? "Unable to create contact record.",
        );
      }
      linkedContact = createdRes.data;
    }

    const convertedAt = new Date().toISOString();
    const { data: updatedLead, error: updErr } = await supabase
      .from("leads")
      .update({
        contact_id: linkedContact.id,
        status: "converted",
        converted_at: convertedAt,
      })
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (updErr || !updatedLead) {
      return errResult("FORBIDDEN", "Unable to convert lead due to permissions.");
    }

    await supabase.from("lead_activities").insert({
      lead_id: id,
      activity_type: "converted_to_contact",
      description: `Converted lead to contact (${linkedContact.name})`,
      metadata: { contactId: linkedContact.id } as Json,
      performed_by: ctx.user.id,
      performed_by_name: ctx.user.name,
    });

    const refreshed = await this.getById(id);
    if (!refreshed) return errResult("INTERNAL_ERROR", "Lead converted, but reload failed.");
    return okResult({ lead: refreshed, contact: linkedContact });
  },

  async exportCsv(query: LeadQuery = {}) {
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in to export authorized leads.");

    const leads = await this.list(query);
    const csv = buildCsvString([
      [
        "Name",
        "Company",
        "Email",
        "Phone",
        "Subject",
        "Card",
        "Status",
        "Priority",
        "Source",
        "Assigned To",
        "Next Follow-up",
        "Created At",
      ],
      ...leads.map((l) => [
        l.name,
        l.company ?? "",
        l.email ?? "",
        l.phone ?? "",
        l.subject ?? "",
        l.cardName ?? "",
        l.status,
        l.priority,
        l.source,
        l.assignedMemberName ?? "",
        l.nextFollowUpAt ?? "",
        l.createdAt,
      ]),
    ]);

    return okResult({
      csv,
      filename: `business-smart-card-leads-${new Date().toISOString().slice(0, 10)}.csv`,
      count: leads.length,
    });
  },

  async delete(id: string) {
    if (!UUID_REGEX.test(id)) return errResult("NOT_FOUND", "Lead not found.");
    const ctx = await supabaseServerSessionService.getCurrentContext();
    if (!ctx) return errResult("UNAUTHENTICATED", "Sign in required.");

    const supabase = await getSupabaseServerClient();
    const { data, error } = await supabase
      .from("leads")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error || !data) {
      return errResult("FORBIDDEN", "Only authorized owners or organization admins can delete leads.");
    }
    return okResult(null);
  },

  async remove(id: string) {
    return this.delete(id);
  },
} satisfies LeadService;
