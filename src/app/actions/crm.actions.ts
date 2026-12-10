"use server";

import { revalidatePath } from "next/cache";

import type { ContactQuery, CreateContactInput, UpdateContactInput } from "@/services/contracts/contact.contract";
import type { CreateManualLeadInput, LeadQuery, ScheduleFollowupInput } from "@/services/contracts/lead.contract";
import type { NotificationQuery } from "@/services/contracts/notification.contract";
import { getServerServices } from "@/services/server";
import type { EnquiryInput, LeadFollowupStatus, LeadPriority, LeadStatus } from "@/types";

function revalidateCrmViews(leadId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/leads");
  revalidatePath("/dashboard/contacts");
  if (leadId) {
    revalidatePath(`/dashboard/leads/${leadId}`);
  }
}

export async function submitEnquiryAction(input: EnquiryInput) {
  const res = await getServerServices().enquiries.submit(input);
  if (res.ok) {
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/leads");
  }
  return res;
}

export async function listLeadsAction(query?: LeadQuery) {
  return getServerServices().leads.list(query);
}

export async function listLeadsPaginatedAction(query?: LeadQuery) {
  return getServerServices().leads.listPaginated(query);
}

export async function getLeadByIdAction(id: string) {
  return getServerServices().leads.getById(id);
}

export async function createManualLeadAction(input: CreateManualLeadInput) {
  const res = await getServerServices().leads.createManual(input);
  if (res.ok && res.data) {
    revalidateCrmViews(res.data.id);
  }
  return res;
}

export async function updateLeadStatusAction(
  id: string,
  status: LeadStatus,
  options?: { lostReason?: string },
) {
  const res = await getServerServices().leads.updateStatus(id, status, options);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function updateLeadPriorityAction(id: string, priority: LeadPriority) {
  const res = await getServerServices().leads.updatePriority(id, priority);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function addLeadNoteAction(id: string, input: { body: string } | string) {
  const res = await getServerServices().leads.addNote(id, input);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function assignLeadAction(id: string, memberId: string | null) {
  const res = await getServerServices().leads.assign(id, memberId);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function scheduleLeadFollowupAction(id: string, input: ScheduleFollowupInput) {
  const res = await getServerServices().leads.scheduleFollowup(id, input);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function updateLeadFollowupStatusAction(
  leadId: string,
  followupId: string,
  status: LeadFollowupStatus,
) {
  const res = await getServerServices().leads.updateFollowupStatus(leadId, followupId, status);
  if (res.ok) revalidateCrmViews(leadId);
  return res;
}

export async function convertLeadToContactAction(
  id: string,
  options?: { existingContactId?: string; forceCreateNew?: boolean },
) {
  const res = await getServerServices().leads.convertToContact(id, options);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function exportLeadsCsvAction(query?: LeadQuery) {
  return getServerServices().leads.exportCsv(query);
}

export async function deleteLeadAction(id: string) {
  const res = await getServerServices().leads.delete(id);
  if (res.ok) revalidateCrmViews(id);
  return res;
}

export async function listContactsAction(query?: ContactQuery) {
  return getServerServices().contacts.list(query);
}

export async function listContactsPaginatedAction(query?: ContactQuery) {
  return getServerServices().contacts.listPaginated(query);
}

export async function getContactByIdAction(id: string) {
  return getServerServices().contacts.getById(id);
}

export async function findDuplicateContactsAction(input: {
  email?: string;
  phone?: string;
  organizationId?: string;
  excludeId?: string;
}) {
  return getServerServices().contacts.findDuplicates(input);
}

export async function createContactAction(input: CreateContactInput) {
  const res = await getServerServices().contacts.create(input);
  if (res.ok) revalidateCrmViews();
  return res;
}

export async function updateContactAction(id: string, patch: UpdateContactInput) {
  const res = await getServerServices().contacts.update(id, patch);
  if (res.ok) revalidateCrmViews();
  return res;
}

export async function exportContactsCsvAction(query?: ContactQuery) {
  return getServerServices().contacts.exportCsv(query);
}

export async function deleteContactAction(id: string) {
  const res = await getServerServices().contacts.delete(id);
  if (res.ok) revalidateCrmViews();
  return res;
}

export async function listNotificationsAction(query?: NotificationQuery) {
  return getServerServices().notifications.list(query);
}

export async function listUnreadNotificationsAction(query?: NotificationQuery) {
  return getServerServices().notifications.listUnread(query);
}

export async function markNotificationReadAction(id: string) {
  const res = await getServerServices().notifications.markRead(id);
  if (res.ok) revalidatePath("/dashboard");
  return res;
}

export async function markAllNotificationsReadAction(query?: NotificationQuery) {
  const res = await getServerServices().notifications.markAllRead(query);
  if (res.ok) revalidatePath("/dashboard");
  return res;
}
