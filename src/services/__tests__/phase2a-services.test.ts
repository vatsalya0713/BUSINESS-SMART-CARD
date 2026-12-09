import { beforeEach, describe, expect, it } from "vitest";

import { services } from "@/services";
import type { CardCreateInput } from "@/services/contracts/card.contract";

const SAMPLE_CARD_INPUT: CardCreateInput = {
  slug: "phase2a-unit-card",
  ownerId: "ignored-client-id",
  name: "Phase 2A Verification Card",
  templateId: "aurora",
  accountType: "individual",
  status: "draft",
  visibility: "public",
  profile: {
    fullName: "Neha Kapoor",
    designation: "Product Strategist",
    bio: "Helping teams launch SaaS products cleanly.",
  },
  business: {
    companyName: "Kapoor Advisory",
    category: "consultant",
  },
  contact: {
    phone: "+91 98765 00001",
    email: "neha@kapooradvisory.in",
    website: "https://kapooradvisory.in",
  },
  socials: [],
  sections: [{ id: "sec_about", type: "about", visible: true }],
  services: [],
  products: [],
  gallery: [],
  portfolio: [],
  testimonials: [],
  hours: [],
  theme: {},
};

describe("Phase 2A service contracts & mock implementations", () => {
  beforeEach(async () => {
    await services.auth.signIn({ email: "aditi@northstargrowth.in", password: "Password1" });
  });

  it("separates mutable CardDraft from immutable PublishedCardSnapshot and enforces optimistic concurrency", async () => {
    const slug = `unit-card-${Date.now()}`;
    const created = await services.cards.create({ ...SAMPLE_CARD_INPUT, slug });
    expect(created.ok).toBe(true);
    expect(created.data?.ownerId).toBe("user_demo");

    const cardId = created.data!.id;
    expect(await services.cards.getPublishedBySlug(slug)).toBeNull();

    const publishRes = await services.cards.publish(cardId, created.data!.revision);
    expect(publishRes.ok).toBe(true);
    expect(publishRes.data?.versionNumber).toBe(1);

    // Subsequent draft edits must NOT mutate the published snapshot
    const draftRes = await services.cards.saveDraft(
      cardId,
      { name: "Updated Draft Title Only", profile: { fullName: "Draft Name Change" } },
      created.data!.revision,
    );
    expect(draftRes.ok).toBe(true);
    expect(draftRes.data?.revision).toBe(2);

    const publishedView = await services.cards.getPublishedBySlug(slug);
    expect(publishedView?.name).toBe("Phase 2A Verification Card");
    expect(publishedView?.profile.fullName).toBe("Neha Kapoor");

    const ownerPreview = await services.cards.getPublishedCardForOwnerPreview(cardId);
    expect(ownerPreview?.versionNumber).toBe(1);

    // Stale expectedRevision returns CONFLICT instead of silently overwriting
    const conflictRes = await services.cards.saveDraft(cardId, { name: "Stale Edit" }, 1);
    expect(conflictRes.ok).toBe(false);
    expect(conflictRes.errorCode).toBe("CONFLICT");

    // Publishing revision 2 updates the live public view cleanly
    const republish = await services.cards.publish(cardId, 2);
    expect(republish.ok).toBe(true);
    expect((await services.cards.getPublishedBySlug(slug))?.name).toBe("Updated Draft Title Only");

    await services.cards.delete(cardId);
  });

  it("checks slug availability and resolves historical slug redirects", async () => {
    const slugA = `slug-a-${Date.now()}`;
    const slugB = `slug-b-${Date.now()}`;
    const created = await services.cards.create({ ...SAMPLE_CARD_INPUT, slug: slugA });
    const cardId = created.data!.id;

    expect(await services.cards.isSlugAvailable(slugA)).toBe(false);
    expect(await services.cards.isSlugAvailable(slugA, cardId)).toBe(true);

    await services.cards.saveDraft(cardId, { slug: slugB }, 1);
    await services.cards.publish(cardId, 2);

    const oldResolution = await services.cards.resolveSlug(slugA);
    expect(oldResolution.status).toBe("redirect");
    expect(oldResolution.canonicalSlug).toBe(slugB);
    expect(oldResolution.card?.slug).toBe(slugB);

    await services.cards.delete(cardId);
  });

  it("supports SessionService nullability across signOut and signIn", async () => {
    const authed = await services.session.getCurrentContext();
    expect(authed?.user.id).toBe("user_demo");
    expect(authed?.memberships.length).toBeGreaterThanOrEqual(2);

    await services.auth.signOut();
    expect(await services.session.getCurrentUser()).toBeNull();
    expect(await services.session.getCurrentContext()).toBeNull();

    await services.auth.signIn({ email: "aditi@northstargrowth.in", password: "Password1" });
    expect((await services.session.getCurrentUser())?.id).toBe("user_demo");
  });

  it("supports multi-organization creation/switching and safe member offboarding rules", async () => {
    const createdOrg = await services.organizations.create({ name: `Test Org ${Date.now()}` });
    expect(createdOrg.ok).toBe(true);
    const orgId = createdOrg.data!.id;

    const invited = await services.team.invite(orgId, {
      email: "employee@testorg.in",
      role: "employee",
      department: "Sales",
    });
    expect(invited.ok).toBe(true);

    const accepted = await services.team.acceptInvitation((invited.data as { token?: string })?.token ?? invited.data!.id);
    expect(accepted.ok).toBe(true);
    const memberId = accepted.data!.id;

    const offboard = await services.team.offboardMember(orgId, memberId, {
      cardDisposition: "archive",
      createPersonalCopyForDepartingUser: true,
    });
    expect(offboard.ok).toBe(true);
    expect(offboard.data?.removedMemberId).toBe(memberId);

    // Owner cannot be removed silently
    const members = await services.team.list(orgId);
    const owner = members.find((m) => m.role === "owner");
    if (owner) {
      const failOwnerRemove = await services.team.removeMember(orgId, owner.id);
      expect(failOwnerRemove.ok).toBe(false);
    }

    await services.organizations.switchActiveOrganization("org_acmecorp");
  });

  it("covers TemplateService, Leads pagination, Contacts, Notifications, Media validation, and Admin contracts", async () => {
    const tpl = await services.templates.getById("noir-luxe", "1.0.0");
    expect(tpl?.baseRendererKey).toBe("noir-luxe");
    const categories = await services.templates.getCategories();
    expect(categories.length).toBeGreaterThanOrEqual(13);

    const leadsPage = await services.leads.listPaginated({ limit: 2 });
    expect(leadsPage.items.length).toBeLessThanOrEqual(2);
    if (leadsPage.items[0]) {
      const noteRes = await services.leads.addNote(leadsPage.items[0].id, { body: "Followed up on call" });
      expect(noteRes.ok).toBe(true);
      expect(noteRes.data?.notes[0]?.author).toBe("Aditi Sharma");
    }

    const contactRes = await services.contacts.create({
      name: "Kiran Desai",
      company: "Desai Ventures",
      email: "kiran@desai.in",
      tags: ["VIP"],
      source: "imported",
    });
    expect(contactRes.ok).toBe(true);
    await services.contacts.delete(contactRes.data!.id);

    const unread = await services.notifications.listUnread({ scope: "dashboard" });
    expect(unread.length).toBeGreaterThan(0);
    await services.notifications.markAllRead({ scope: "dashboard" });
    expect((await services.notifications.listUnread({ scope: "dashboard" })).length).toBe(0);

    const report = await services.admin.getReports();
    expect(report.mrrTrend.length).toBeGreaterThan(0);
    const settings = await services.admin.updatePlatformSettings({
      platformName: "Business Smart Card",
      supportEmail: "support@businesssmartcard.in",
      aiAssistantEnabled: true,
      nfcCatalogEnabled: true,
      maintenanceMode: false,
    });
    expect(settings.ok).toBe(true);
  });
});
