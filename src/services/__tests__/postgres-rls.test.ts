import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase", "migrations");

const USER_OWNER = "11111111-1111-4111-8111-111111111111";
const USER_ADMIN = "22222222-2222-4222-8222-222222222222";
const USER_EDITOR = "33333333-3333-4333-8333-333333333333";
const USER_VIEWER = "44444444-4444-4444-8444-444444444444";
const USER_OUTSIDER = "55555555-5555-4555-8555-555555555555";
const USER_PLATFORM_ADMIN = "66666666-6666-4666-8666-666666666666";
const USER_SUPPORT_ADMIN = "77777777-7777-4777-8777-777777777777";

let db: PGlite;
let org1Id = "";
let org2Id = "";
let personalCardId = "";
let orgCardId = "";
let privateCardId = "";

async function asUser<T>(
  uid: string | null,
  fn: (tx: { query: PGlite["query"] }) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    if (uid) {
      await tx.exec(`
        SET LOCAL ROLE authenticated;
        SELECT set_config('request.jwt.claim.role', 'authenticated', true);
        SELECT set_config('request.jwt.claim.sub', '${uid}', true);
      `);
    } else {
      await tx.exec(`
        SET LOCAL ROLE anon;
        SELECT set_config('request.jwt.claim.role', 'anon', true);
        SELECT set_config('request.jwt.claim.sub', '', true);
      `);
    }
    return fn(tx);
  });
}

describe("PostgreSQL real migrations, RLS policies & cross-tenant security (PGlite)", () => {
  beforeAll(async () => {
    db = new PGlite();

    // Bootstrap minimal Supabase auth schema, roles, and auth.uid() inside real PostgreSQL
    await db.exec(`
      CREATE SCHEMA IF NOT EXISTS auth;
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      GRANT USAGE ON SCHEMA public TO anon, authenticated;
      GRANT USAGE ON SCHEMA auth TO authenticated;

      CREATE TABLE auth.users (
        id UUID PRIMARY KEY,
        email TEXT,
        raw_user_meta_data JSONB DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ DEFAULT now()
      );

      CREATE OR REPLACE FUNCTION auth.uid()
      RETURNS UUID
      LANGUAGE sql
      STABLE
      AS $$
        SELECT NULLIF(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$;
    `);

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith(".sql"))
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(7);

    // Run 0001-0006, apply Supabase-style broad default table grants to anon + authenticated,
    // then run 0007+ so migration 0007's REVOKE ALL FROM anon is genuinely tested!
    const baselineFiles = files.filter((f) => f < "202612090007");
    const hardeningFiles = files.filter((f) => f >= "202612090007");

    expect(files.some((f) => f.includes("0008"))).toBe(true);
    expect(files.some((f) => f.includes("0009"))).toBe(true);

    for (const file of baselineFiles) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      await db.exec(sql);
    }

    await db.exec(`
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;
    `);

    for (const file of hardeningFiles) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      await db.exec(sql);
    }

    await db.exec(`
      INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
        ('${USER_OWNER}', 'owner@acme.in', '{"full_name":"Org Owner"}'),
        ('${USER_ADMIN}', 'admin@acme.in', '{"full_name":"Org Admin"}'),
        ('${USER_EDITOR}', 'editor@acme.in', '{"full_name":"Org Editor"}'),
        ('${USER_VIEWER}', 'viewer@acme.in', '{"full_name":"Org Viewer"}'),
        ('${USER_OUTSIDER}', 'outsider@other.in', '{"full_name":"Outsider User"}'),
        ('${USER_PLATFORM_ADMIN}', 'sysadmin@bsc.in', '{"full_name":"Platform Admin"}'),
        ('${USER_SUPPORT_ADMIN}', 'support@bsc.in', '{"full_name":"Support Admin"}');

      INSERT INTO public.platform_admins (user_id, role) VALUES
        ('${USER_PLATFORM_ADMIN}', 'super_admin'),
        ('${USER_SUPPORT_ADMIN}', 'support_admin');
    `);
  });

  afterAll(async () => {
    await db.close();
  });

  it("enables RLS on every tenant-sensitive table cleanly including 0007 tables", async () => {
    const res = await db.query<{ relname: string; relrowsecurity: boolean }>(`
      SELECT relname, relrowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY relname;
    `);
    const rows = res.rows;
    expect(rows.length).toBeGreaterThanOrEqual(12);
    for (const r of rows) {
      expect(r.relrowsecurity, `RLS must be enabled on ${r.relname}`).toBe(true);
    }
  });

  it("creates profiles via auth.users trigger and blocks unrelated reads or account_status escalation", async () => {
    const own = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string; full_name: string }>("SELECT id, full_name FROM public.profiles"),
    );
    expect(own.rows).toHaveLength(1);
    expect(own.rows[0].full_name).toBe("Org Owner");

    const target = await asUser(USER_OWNER, (tx) =>
      tx.query(`SELECT id FROM public.profiles WHERE id = '${USER_OUTSIDER}'`),
    );
    expect(target.rows).toHaveLength(0);

    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`UPDATE public.profiles SET account_status = 'suspended' WHERE id = '${USER_OWNER}'`),
      ),
    ).rejects.toThrow(/account_status/i);

    await asUser(USER_OWNER, (tx) =>
      tx.query(`UPDATE public.profiles SET full_name = 'Updated Owner' WHERE id = '${USER_OWNER}'`),
    );
    const updated = await asUser(USER_OWNER, (tx) =>
      tx.query<{ full_name: string }>(`SELECT full_name FROM public.profiles WHERE id = '${USER_OWNER}'`),
    );
    expect(updated.rows[0].full_name).toBe("Updated Owner");
  });

  it("isolates per-user account preferences & privacy in user_settings across users and denies anon", async () => {
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.user_settings (user_id, theme, default_currency, show_powered_by_badge)
        VALUES ('${USER_OWNER}', 'dark', 'USD', false)
      `),
    );
    await asUser(USER_OUTSIDER, (tx) =>
      tx.query(`
        INSERT INTO public.user_settings (user_id, theme, default_currency, show_powered_by_badge)
        VALUES ('${USER_OUTSIDER}', 'light', 'INR', true)
      `),
    );

    const ownerSettings = await asUser(USER_OWNER, (tx) =>
      tx.query<{ user_id: string; theme: string; show_powered_by_badge: boolean }>(
        `SELECT user_id, theme, show_powered_by_badge FROM public.user_settings`,
      ),
    );
    expect(ownerSettings.rows).toHaveLength(1);
    expect(ownerSettings.rows[0].user_id).toBe(USER_OWNER);
    expect(ownerSettings.rows[0].theme).toBe("dark");
    expect(ownerSettings.rows[0].show_powered_by_badge).toBe(false);

    // Outsider cannot overwrite or insert settings belonging to USER_OWNER
    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(`
          INSERT INTO public.user_settings (user_id, theme)
          VALUES ('${USER_OWNER}', 'light')
        `),
      ),
    ).rejects.toThrow();

    await expect(
      asUser(null, (tx) => tx.query(`SELECT * FROM public.user_settings`)),
    ).rejects.toThrow(/permission denied/i);
  });

  it("protects platform_admins from normal user self-promotion while authorizing real admins", async () => {
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`INSERT INTO public.platform_admins (user_id, role) VALUES ('${USER_OWNER}', 'super_admin')`),
      ),
    ).rejects.toThrow();

    const normalCheck = await asUser(USER_OWNER, (tx) =>
      tx.query<{ ok: boolean }>(`SELECT public.is_platform_admin(auth.uid()) AS ok`),
    );
    expect(normalCheck.rows[0].ok).toBe(false);

    const adminCheck = await asUser(USER_PLATFORM_ADMIN, (tx) =>
      tx.query<{ ok: boolean }>(`SELECT public.is_platform_admin(auth.uid()) AS ok`),
    );
    expect(adminCheck.rows[0].ok).toBe(true);
  });

  it("enforces multi-org RBAC (owner/admin/editor/viewer) & denies cross-organization access", async () => {
    const org1Res = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(
        `SELECT public.create_organization_with_owner('Acme Growth', 'acme-growth') AS id`,
      ),
    );
    org1Id = org1Res.rows[0].id;

    const org2Res = await asUser(USER_OUTSIDER, (tx) =>
      tx.query<{ id: string }>(
        `SELECT public.create_organization_with_owner('Other Studio', 'other-studio') AS id`,
      ),
    );
    org2Id = org2Res.rows[0].id;

    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.organization_memberships (organization_id, user_id, role, status) VALUES
          ('${org1Id}', '${USER_ADMIN}', 'admin', 'active'),
          ('${org1Id}', '${USER_EDITOR}', 'editor', 'active'),
          ('${org1Id}', '${USER_VIEWER}', 'viewer', 'active');
      `),
    );

    const outsiderRead = await asUser(USER_OUTSIDER, (tx) =>
      tx.query(`SELECT id FROM public.organizations WHERE id = '${org1Id}'`),
    );
    expect(outsiderRead.rows).toHaveLength(0);

    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(
          `INSERT INTO public.organization_memberships (organization_id, user_id, role) VALUES ('${org1Id}', '${USER_OUTSIDER}', 'admin')`,
        ),
      ),
    ).rejects.toThrow();

    await expect(
      asUser(USER_ADMIN, (tx) =>
        tx.query(
          `UPDATE public.organization_memberships SET role = 'owner' WHERE organization_id = '${org1Id}' AND user_id = '${USER_ADMIN}'`,
        ),
      ),
    ).rejects.toThrow(/escalate|owner/i);

    const viewerDepts = await asUser(USER_VIEWER, (tx) =>
      tx.query(`SELECT name FROM public.departments WHERE organization_id = '${org1Id}'`),
    );
    expect(viewerDepts.rows).toHaveLength(1);

    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`INSERT INTO public.departments (organization_id, name) VALUES ('${org1Id}', 'Rogue Dept')`),
      ),
    ).rejects.toThrow();

    await expect(
      asUser(USER_EDITOR, (tx) =>
        tx.query(`UPDATE public.organizations SET name = 'Hijacked' WHERE id = '${org1Id}'`),
      ),
    ).rejects.toThrow(/row-level security|permission|policy/i).catch(() => "0_rows");
    const orgCheck = await db.query<{ name: string }>(
      `SELECT name FROM public.organizations WHERE id = '${org1Id}'`,
    );
    expect(orgCheck.rows[0].name).toBe("Acme Growth");
  });

  it("enforces cross-organization composite FKs on assigned_member_id and department_memberships", async () => {
    const org1EditorMem = await db.query<{ id: string }>(
      `SELECT id FROM public.organization_memberships WHERE organization_id = '${org1Id}' AND user_id = '${USER_EDITOR}'`,
    );
    const org2OwnerMem = await db.query<{ id: string }>(
      `SELECT id FROM public.organization_memberships WHERE organization_id = '${org2Id}' AND user_id = '${USER_OUTSIDER}'`,
    );
    const org1Dept = await db.query<{ id: string }>(
      `SELECT id FROM public.departments WHERE organization_id = '${org1Id}' LIMIT 1`,
    );

    const editorMemId = org1EditorMem.rows[0].id;
    const outsiderMemId = org2OwnerMem.rows[0].id;
    const dept1Id = org1Dept.rows[0].id;

    // Invalid: Org 1 card referencing Org 2 membership must be rejected by composite FK
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`
          INSERT INTO public.business_cards (slug, ownership_type, organization_id, assigned_member_id, name, template_id)
          VALUES ('cross-org-card', 'organization', '${org1Id}', '${outsiderMemId}', 'Cross Org Bad', 'aurora')
        `),
      ),
    ).rejects.toThrow(/fk_business_cards_assigned_member_same_org|foreign key/i);

    // Valid: Org 1 card referencing Org 1 membership succeeds
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.business_cards (slug, ownership_type, organization_id, assigned_member_id, name, template_id)
        VALUES ('same-org-card', 'organization', '${org1Id}', '${editorMemId}', 'Same Org Good', 'aurora')
      `),
    );

    // Invalid: Linking Org 1 department to Org 2 membership rejected by composite FK
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`
          INSERT INTO public.department_memberships (organization_id, department_id, membership_id)
          VALUES ('${org1Id}', '${dept1Id}', '${outsiderMemId}')
        `),
      ),
    ).rejects.toThrow(/fk_dept_memberships_member_same_org|foreign key/i);

    // Valid: Linking Org 1 department to Org 1 membership succeeds
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.department_memberships (organization_id, department_id, membership_id)
        VALUES ('${org1Id}', '${dept1Id}', '${editorMemId}')
      `),
    );
  });

  it("enforces card ownership, anon private-table revocation, public view visibility, and atomic slug history", async () => {
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`
          INSERT INTO public.business_cards (slug, ownership_type, owner_user_id, organization_id, name, template_id)
          VALUES ('invalid-combo', 'individual', '${USER_OWNER}', '${org1Id}', 'Invalid', 'aurora')
        `),
      ),
    ).rejects.toThrow();

    const indRes = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.business_cards (slug, ownership_type, owner_user_id, name, template_id, status, visibility)
        VALUES ('owner-public-card', 'individual', '${USER_OWNER}', 'Owner Public Card', 'aurora', 'published', 'public')
        RETURNING id;
      `),
    );
    personalCardId = indRes.rows[0].id;

    const privRes = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.business_cards (slug, ownership_type, owner_user_id, name, template_id, status, visibility)
        VALUES ('owner-private-card', 'individual', '${USER_OWNER}', 'Private Published', 'aurora', 'published', 'private')
        RETURNING id;
      `),
    );
    privateCardId = privRes.rows[0].id;

    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(
          `UPDATE public.business_cards SET ownership_type = 'organization', owner_user_id = NULL, organization_id = '${org1Id}' WHERE id = '${personalCardId}'`,
        ),
      ),
    ).rejects.toThrow(/ownership transfer/i);

    const orgCardRes = await asUser(USER_EDITOR, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.business_cards (slug, ownership_type, organization_id, name, template_id, status, visibility, account_type)
        VALUES ('acme-unlisted-card', 'organization', '${org1Id}', 'Acme Unlisted Card', 'slate-pro', 'published', 'unlisted', 'organization')
        RETURNING id;
      `),
    );
    orgCardId = orgCardRes.rows[0].id;

    await asUser(USER_EDITOR, async (tx) => {
      await tx.query(`
        INSERT INTO public.card_drafts (card_id, revision, template_id, content)
        VALUES ('${orgCardId}', 2, 'slate-pro', '{"profile":{"fullName":"Secret Unsaved Draft"}}'::jsonb);
      `);
      await tx.query(`
        INSERT INTO public.card_published_snapshots (card_id, slug, version_number, template_id, template_version, visibility, content, published_by)
        VALUES ('${orgCardId}', 'acme-unlisted-card', 1, 'slate-pro', '1.0.0', 'unlisted', '{"profile":{"fullName":"Published Unlisted Name"}}'::jsonb, '${USER_EDITOR}');
      `);
    });
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.card_published_snapshots (card_id, slug, version_number, template_id, template_version, visibility, content, published_by)
        VALUES
          ('${personalCardId}', 'owner-public-card', 1, 'aurora', '1.0.0', 'public', '{"profile":{"fullName":"Public Card"}}'::jsonb, '${USER_OWNER}'),
          ('${privateCardId}', 'owner-private-card', 1, 'aurora', '1.0.0', 'private', '{"profile":{"fullName":"Secret Private Card"}}'::jsonb, '${USER_OWNER}');
      `),
    );

    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(
          `INSERT INTO public.card_drafts (card_id, revision, template_id, content) VALUES ('${personalCardId}', 1, 'aurora', '{}'::jsonb)`,
        ),
      ),
    ).rejects.toThrow();

    // Anonymous private-table access is strictly denied across all private tables
    for (const privTbl of [
      "profiles",
      "platform_admins",
      "organizations",
      "organization_memberships",
      "departments",
      "department_memberships",
      "business_cards",
      "card_drafts",
      "card_published_snapshots",
      "user_settings",
      "organization_invitations",
    ]) {
      await expect(
        asUser(null, (tx) => tx.query(`SELECT 1 FROM public.${privTbl} LIMIT 1`)),
      ).rejects.toThrow(/permission denied/i);
    }

    // Public view exposes ONLY published public/unlisted cards
    const anonView = await asUser(null, (tx) =>
      tx.query<{ slug: string }>(`SELECT slug FROM public.public_published_cards ORDER BY slug`),
    );
    expect(anonView.rows.map((r) => r.slug)).toEqual(["acme-unlisted-card", "owner-public-card"]);

    // Atomic slug rename stores retired slug in card_slug_history & preserves public resolution
    await asUser(USER_OWNER, (tx) =>
      tx.query(`SELECT public.update_card_slug('${personalCardId}', 'owner-public-renamed')`),
    );
    const historyRow = await asUser(null, (tx) =>
      tx.query<{ slug: string; card_id: string }>(
        `SELECT slug, card_id FROM public.card_slug_history WHERE slug = 'owner-public-card'`,
      ),
    );
    expect(historyRow.rows).toHaveLength(1);
    expect(historyRow.rows[0].card_id).toBe(personalCardId);

    // Outsider cannot hijack or steal retired/active slug (case-insensitive check)
    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(`SELECT public.update_card_slug('${personalCardId}', 'hijacked-slug')`),
      ),
    ).rejects.toThrow(/permission denied/i);

    const outsiderOwnCard = await asUser(USER_OUTSIDER, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.business_cards (slug, ownership_type, owner_user_id, name, template_id)
        VALUES ('outsider-own', 'individual', '${USER_OUTSIDER}', 'Outsider Own', 'aurora')
        RETURNING id;
      `),
    );
    const outsiderCardId = outsiderOwnCard.rows[0].id;

    // Concurrent race between outsider stealing active slug vs case-insensitive duplicate
    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(`SELECT public.update_card_slug('${outsiderCardId}', 'OWNER-PUBLIC-RENAMED')`),
      ),
    ).rejects.toThrow(/claimed|duplicate/i);

    // Claiming an old retired slug by another card also fails
    const availCheck = await asUser(USER_OUTSIDER, (tx) =>
      tx.query<{ ok: boolean }>(`SELECT public.check_slug_available('owner-public-card', '${outsiderCardId}') AS ok`),
    );
    expect(availCheck.rows[0].ok).toBe(false);

    // Concurrent competing slug claims on two cards owned by outsider & owner resolve cleanly with 1 failure
    const race = await Promise.allSettled([
      asUser(USER_OWNER, (tx) => tx.query(`SELECT public.update_card_slug('${personalCardId}', 'race-target-slug')`)),
      asUser(USER_OUTSIDER, (tx) => tx.query(`SELECT public.update_card_slug('${outsiderCardId}', 'race-target-slug')`)),
    ]);
    const fulfilled = race.filter((r) => r.status === "fulfilled").length;
    expect(fulfilled).toBe(1);
  });

  it("persists organization invitations with token_hash, enforces invite RBAC, and accepts atomically", async () => {
    // 64-char sha256 hex placeholder hash
    const validHash = "a".repeat(64);
    const adminInviteHash = "b".repeat(64);
    const rogueHash = "c".repeat(64);

    // Viewer cannot create invitations
    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`
          INSERT INTO public.organization_invitations (organization_id, email, role, token_hash, expires_at)
          VALUES ('${org1Id}', 'newperson@acme.in', 'employee', '${rogueHash}', now() + interval '7 days')
        `),
      ),
    ).rejects.toThrow();

    // Admin cannot invite another admin (owner only)
    await expect(
      asUser(USER_ADMIN, (tx) =>
        tx.query(`
          INSERT INTO public.organization_invitations (organization_id, email, role, token_hash, expires_at)
          VALUES ('${org1Id}', 'newadmin@acme.in', 'admin', '${adminInviteHash}', now() + interval '7 days')
        `),
      ),
    ).rejects.toThrow();

    // Inviting directly as 'owner' fails CHECK constraint
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`
          INSERT INTO public.organization_invitations (organization_id, email, role, token_hash, expires_at)
          VALUES ('${org1Id}', 'coowner@acme.in', 'owner', '${rogueHash}', now() + interval '7 days')
        `),
      ),
    ).rejects.toThrow();

    // Owner creates legitimate pending invitation for outsider@other.in
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.organization_invitations (organization_id, email, role, department, token_hash, invited_by, expires_at)
        VALUES ('${org1Id}', 'outsider@other.in', 'employee', 'Sales', '${validHash}', '${USER_OWNER}', now() + interval '7 days')
      `),
    );

    // Wrong-email authenticated user cannot accept
    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`SELECT public.accept_organization_invitation('${validHash}')`),
      ),
    ).rejects.toThrow(/email/i);

    // Matching user (outsider@other.in) accepts cleanly & becomes active org1 employee
    const acceptRes = await asUser(USER_OUTSIDER, (tx) =>
      tx.query<{ id: string }>(`SELECT public.accept_organization_invitation('${validHash}') AS id`),
    );
    expect(acceptRes.rows[0].id).toBeTruthy();

    // Replaying same token fails cleanly
    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(`SELECT public.accept_organization_invitation('${validHash}')`),
      ),
    ).rejects.toThrow(/no longer active/i);
  });

  it("enforces migration 0008 atomic card creation, immutable publish snapshots, versioning, and unpublish removal", async () => {
    // Unauthenticated user cannot call create_card_with_draft
    await expect(
      asUser(null, (tx) =>
        tx.query(`
          SELECT public.create_card_with_draft(
            'anon-blocked-card', 'individual', NULL, NULL,
            'Anon Card', 'aurora', '1.0.0', 'public', '{"profile":{"fullName":"Anon"}}'::jsonb
          )
        `),
      ),
    ).rejects.toThrow(/permission denied|authentication/i);

    // Viewer cannot create an organization card (only owner/admin/manager/editor)
    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`
          SELECT public.create_card_with_draft(
            'viewer-blocked-org-card', 'organization', '${org1Id}', NULL,
            'Viewer Card', 'aurora', '1.0.0', 'public', '{"profile":{"fullName":"Viewer"}}'::jsonb
          )
        `),
      ),
    ).rejects.toThrow(/insufficient organization permissions/i);

    // Owner creates 2 personal cards atomically (multiple cards support)
    const c1Res = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        SELECT public.create_card_with_draft(
          'phase2c-live-one', 'individual', NULL, NULL,
          'Phase 2C Card 1', 'aurora', '1.0.0', 'public',
          '{"profile":{"fullName":"Owner One","designation":"Founder","bio":"Bio"},"business":{"companyName":"Acme","category":"consultant"},"contact":{"email":"one@acme.in"}}'::jsonb
        ) AS id
      `),
    );
    const card1 = c1Res.rows[0].id;

    const c2Res = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        SELECT public.create_card_with_draft(
          'phase2c-live-two', 'individual', NULL, NULL,
          'Phase 2C Card 2', 'noir-luxe', '1.0.0', 'unlisted',
          '{"profile":{"fullName":"Owner Two","designation":"Advisor","bio":"Bio"},"business":{"companyName":"Acme 2","category":"consultant"},"contact":{"email":"two@acme.in"}}'::jsonb
        ) AS id
      `),
    );
    expect(c2Res.rows[0].id).not.toBe(card1);

    // Outsider cannot publish Owner's card
    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(`SELECT * FROM public.publish_card_snapshot('${card1}', 1)`),
      ),
    ).rejects.toThrow(/permission denied/i);

    // Stale expected_revision fails cleanly
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`SELECT * FROM public.publish_card_snapshot('${card1}', 99)`),
      ),
    ).rejects.toThrow(/draft changed/i);

    // Valid publish creates snapshot v1 & sets card published
    const snap1 = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string; version_number: number }>(
        `SELECT id, version_number FROM public.publish_card_snapshot('${card1}', 1)`,
      ),
    );
    expect(snap1.rows[0].version_number).toBe(1);

    // Published snapshot is immutable: RLS prevents UPDATE (0 rows) AND trigger blocks privileged UPDATE
    const rlsUpdate = await asUser(USER_OWNER, (tx) =>
      tx.query(
        `UPDATE public.card_published_snapshots SET slug = 'tampered' WHERE id = '${snap1.rows[0].id}'`,
      ),
    );
    expect(rlsUpdate.affectedRows).toBe(0);

    await expect(
      db.query(
        `UPDATE public.card_published_snapshots SET slug = 'tampered' WHERE id = '${snap1.rows[0].id}'`,
      ),
    ).rejects.toThrow(/immutable/i);

    // Update draft & republish -> creates snapshot v2 without overwriting v1
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        UPDATE public.card_drafts
        SET revision = 2, content = '{"profile":{"fullName":"Owner One V2","designation":"CEO","bio":"Updated"}}'::jsonb
        WHERE card_id = '${card1}'
      `),
    );
    const snap2 = await asUser(USER_OWNER, (tx) =>
      tx.query<{ version_number: number }>(
        `SELECT version_number FROM public.publish_card_snapshot('${card1}', 2)`,
      ),
    );
    expect(snap2.rows[0].version_number).toBe(2);

    const viewV2 = await asUser(null, (tx) =>
      tx.query<{ content: { profile: { fullName: string } } }>(
        `SELECT content FROM public.public_published_cards WHERE slug = 'phase2c-live-one'`,
      ),
    );
    expect(viewV2.rows[0].content.profile.fullName).toBe("Owner One V2");

    // Unpublish removes card from public_published_cards immediately
    await asUser(USER_OWNER, (tx) =>
      tx.query(`UPDATE public.business_cards SET status = 'unpublished' WHERE id = '${card1}'`),
    );
    const viewAfterUnpublish = await asUser(null, (tx) =>
      tx.query(`SELECT card_id FROM public.public_published_cards WHERE slug = 'phase2c-live-one'`),
    );
    expect(viewAfterUnpublish.rows).toHaveLength(0);
  });

  it("enforces migration 0009 public enquiry RPC, duplicate guard, multi-tenant lead/contact RLS, cross-org rejection, and notifications", async () => {
    // 1. Anonymous users cannot query private CRM tables directly
    for (const crmTbl of [
      "contacts",
      "leads",
      "lead_notes",
      "lead_activities",
      "lead_followups",
      "notifications",
    ]) {
      await expect(
        asUser(null, (tx) => tx.query(`SELECT 1 FROM public.${crmTbl} LIMIT 1`)),
      ).rejects.toThrow(/permission denied/i);
    }

    // 2. Publish an individual card and an org card cleanly for enquiry tests
    const ownerCardRes = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        SELECT public.create_card_with_draft(
          'phase2d-owner-pub', 'individual', NULL, NULL,
          'Owner Consulting Card', 'aurora', '1.0.0', 'public',
          '{"profile":{"fullName":"Owner"}}'::jsonb
        ) AS id
      `),
    );
    const ownerCardId = ownerCardRes.rows[0].id;
    await asUser(USER_OWNER, (tx) => tx.query(`SELECT * FROM public.publish_card_snapshot('${ownerCardId}', 1)`));

    const draftOnlyRes = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        SELECT public.create_card_with_draft(
          'phase2d-owner-draft', 'individual', NULL, NULL,
          'Draft Only Card', 'aurora', '1.0.0', 'public',
          '{"profile":{"fullName":"Draft"}}'::jsonb
        ) AS id
      `),
    );
    expect(draftOnlyRes.rows[0].id).toBeTruthy();

    // 3. Anonymous enquiry against private, draft, or missing cards fails cleanly
    await expect(
      asUser(null, (tx) =>
        tx.query(`
          SELECT * FROM public.submit_public_card_enquiry(
            'owner-private-card', 'Visitor', 'v@acme.in', NULL, NULL, NULL, 'Should fail on private card', 'email', true, 'public_website', NULL
          )
        `),
      ),
    ).rejects.toThrow(/unavailable/i);

    await expect(
      asUser(null, (tx) =>
        tx.query(`
          SELECT * FROM public.submit_public_card_enquiry(
            'phase2d-owner-draft', 'Visitor', 'v@acme.in', NULL, NULL, NULL, 'Should fail on draft card', 'email', true, 'public_website', NULL
          )
        `),
      ),
    ).rejects.toThrow(/unavailable/i);

    // 4. Valid anonymous enquiry against published card creates lead + activity + owner notification
    const pubEnq = await asUser(null, (tx) =>
      tx.query<{ lead_id: string }>(`
        SELECT * FROM public.submit_public_card_enquiry(
          'phase2d-owner-pub', 'Ananya Visitor', 'ananya@client.in', '+91 98111 22334',
          'Client Co', 'Advisory', 'Need help launching our product', 'whatsapp', true, 'qr_code', 'hash-unique-1'
        )
      `),
    );
    const ownerLeadId = pubEnq.rows[0].lead_id;
    expect(ownerLeadId).toBeTruthy();

    // 5. Duplicate submission within 10m fails cleanly with duplicate exception
    await expect(
      asUser(null, (tx) =>
        tx.query(`
          SELECT * FROM public.submit_public_card_enquiry(
            'phase2d-owner-pub', 'Ananya Visitor', 'ananya@client.in', '+91 98111 22334',
            'Client Co', 'Advisory', 'Need help launching our product', 'whatsapp', true, 'qr_code', 'hash-unique-1'
          )
        `),
      ),
    ).rejects.toThrow(/duplicate enquiry/i);

    // Owner sees new lead, activity, and notification; unrelated user does NOT
    const ownerNotifs = await asUser(USER_OWNER, (tx) =>
      tx.query<{ lead_id: string; read: boolean }>(
        `SELECT lead_id, read FROM public.notifications WHERE lead_id = '${ownerLeadId}'`,
      ),
    );
    expect(ownerNotifs.rows).toHaveLength(1);
    expect(ownerNotifs.rows[0].read).toBe(false);

    const otherLeads = await asUser(USER_OUTSIDER, (tx) =>
      tx.query(`SELECT id FROM public.leads WHERE id = '${ownerLeadId}'`),
    );
    expect(otherLeads.rows).toHaveLength(0);

    await expect(
      asUser(USER_OUTSIDER, (tx) =>
        tx.query(`UPDATE public.leads SET status = 'converted' WHERE id = '${ownerLeadId}'`),
      ),
    ).resolves.toMatchObject({ affectedRows: 0 });

    // Owner cannot arbitrarily mutate lead ownership across tenants
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`UPDATE public.leads SET owner_user_id = '${USER_OUTSIDER}' WHERE id = '${ownerLeadId}'`),
      ),
    ).rejects.toThrow(/ownership/i);

    // 6. Organization card enquiry & strict role separation
    // acme-unlisted-card (orgCardId) is already published + unlisted on org1Id!
    const orgEnq = await asUser(null, (tx) =>
      tx.query<{ lead_id: string }>(`
        SELECT * FROM public.submit_public_card_enquiry(
          'acme-unlisted-card', 'Rohan Org Lead', 'rohan@enterprise.in', NULL,
          'Enterprise Co', 'Team Rollout', 'Want 50 NFC cards and CRM seats', 'email', true, 'public_website', 'hash-org-1'
        )
      `),
    );
    const orgLeadId = orgEnq.rows[0].lead_id;

    // Viewer can READ org lead, but cannot UPDATE, add notes, or DELETE
    const viewerRead = await asUser(USER_VIEWER, (tx) =>
      tx.query(`SELECT id FROM public.leads WHERE id = '${orgLeadId}'`),
    );
    expect(viewerRead.rows).toHaveLength(1);

    const viewerUpdate = await asUser(USER_VIEWER, (tx) =>
      tx.query(`UPDATE public.leads SET status = 'contacted' WHERE id = '${orgLeadId}'`),
    );
    expect(viewerUpdate.affectedRows).toBe(0);

    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`
          INSERT INTO public.lead_notes (lead_id, author_user_id, author_name, note)
          VALUES ('${orgLeadId}', '${USER_VIEWER}', 'Viewer', 'Should fail RLS')
        `),
      ),
    ).rejects.toThrow(/row-level security/i);

    // Employee (USER_OUTSIDER accepted org1 invite earlier) CANNOT read unassigned org1 lead
    const empBeforeAssign = await asUser(USER_OUTSIDER, (tx) =>
      tx.query(`SELECT id FROM public.leads WHERE id = '${orgLeadId}'`),
    );
    expect(empBeforeAssign.rows).toHaveLength(0);

    // Assigning lead to org2 membership from org1 fails composite FK!
    const org2MemRes = await db.query<{ id: string }>(
      `SELECT id FROM public.organization_memberships WHERE organization_id = '${org2Id}' LIMIT 1`,
    );
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`UPDATE public.leads SET assigned_member_id = '${org2MemRes.rows[0].id}' WHERE id = '${orgLeadId}'`),
      ),
    ).rejects.toThrow(/fk_leads_assigned_member_same_org|foreign key/i);

    // Assigning org1 lead to org1 employee membership unlocks read for that employee
    const empOrg1MemRes = await db.query<{ id: string }>(
      `SELECT id FROM public.organization_memberships WHERE organization_id = '${org1Id}' AND user_id = '${USER_OUTSIDER}'`,
    );
    await asUser(USER_OWNER, (tx) =>
      tx.query(`UPDATE public.leads SET assigned_member_id = '${empOrg1MemRes.rows[0].id}', status = 'qualified' WHERE id = '${orgLeadId}'`),
    );
    const empAfterAssign = await asUser(USER_OUTSIDER, (tx) =>
      tx.query<{ status: string }>(`SELECT status FROM public.leads WHERE id = '${orgLeadId}'`),
    );
    expect(empAfterAssign.rows).toHaveLength(1);
    expect(empAfterAssign.rows[0].status).toBe("qualified");

    // Non-member (USER_SUPPORT_ADMIN has no org1 membership) is completely isolated
    const nonMemberRead = await asUser(USER_SUPPORT_ADMIN, (tx) =>
      tx.query(`SELECT id FROM public.leads WHERE id = '${orgLeadId}'`),
    );
    expect(nonMemberRead.rows).toHaveLength(0);

    // Contacts & follow-ups respect individual/org isolation
    const cRes = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.contacts (ownership_type, owner_user_id, name, email, phone, source)
        VALUES ('individual', '${USER_OWNER}', 'Ananya Visitor', 'ANANYA@Client.IN', '+91 98111 22334', 'lead')
        RETURNING id
      `),
    );
    const contactId = cRes.rows[0].id;
    const contactOtherRead = await asUser(USER_SUPPORT_ADMIN, (tx) =>
      tx.query(`SELECT id FROM public.contacts WHERE id = '${contactId}'`),
    );
    expect(contactOtherRead.rows).toHaveLength(0);

    await asUser(USER_OWNER, (tx) =>
      tx.query(`UPDATE public.leads SET contact_id = '${contactId}', status = 'converted' WHERE id = '${ownerLeadId}'`),
    );
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.lead_followups (lead_id, scheduled_at, status, notes, created_by)
        VALUES ('${ownerLeadId}', now() + interval '1 day', 'pending', 'Onboarding kickoff call', '${USER_OWNER}')
      `),
    );
    const fuCount = await asUser(USER_OWNER, (tx) =>
      tx.query(`SELECT id FROM public.lead_followups WHERE lead_id = '${ownerLeadId}'`),
    );
    expect(fuCount.rows).toHaveLength(1);
  });

  it("enforces Migration 0010 custom_card_templates ownership isolation, org RBAC, and anti-transfer triggers", async () => {
    const sampleDesign = JSON.stringify({
      schemaVersion: 1,
      designName: "Studio Onyx",
      category: "luxury",
      description: "Test blueprint",
      baseTemplateId: "noir-luxe",
      front: { background: "#101114", layout: "executive-minimal", elements: [] },
      back: { background: "#101114", layout: "contact-qr", elements: [] },
      theme: {
        primary: "#C6A15A",
        accent: "#E5CB91",
        surface: "#191A1E",
        text: "#F7F4EC",
        mutedText: "#B9B4AA",
        border: "#8E6934",
      },
      typography: { heading: "cormorant", body: "manrope" },
      material: { surface: "matte-black", finish: "gold-foil", edge: "metallic-gold" },
      physical: { cornerRadius: 16, thickness: 14 },
    });

    // 1. Anonymous visitor cannot read or write custom_card_templates
    await expect(
      asUser(null, (tx) => tx.query("SELECT id FROM public.custom_card_templates")),
    ).rejects.toThrow(/permission denied/i);

    // 2. Owner saves private personal custom template; outsider is completely isolated
    const privRes = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.custom_card_templates (
          owner_type, owner_user_id, created_by_user_id, name, description,
          category, visibility, design_config
        ) VALUES (
          'individual', '${USER_OWNER}', '${USER_OWNER}', 'Private Noir Blueprint',
          'Executive bespoke', 'luxury', 'private', '${sampleDesign}'::jsonb
        ) RETURNING id
      `),
    );
    const privTplId = privRes.rows[0].id;

    const outsiderReadPriv = await asUser(USER_OUTSIDER, (tx) =>
      tx.query(`SELECT id FROM public.custom_card_templates WHERE id = '${privTplId}'`),
    );
    expect(outsiderReadPriv.rows).toHaveLength(0);

    // 3. Anti-transfer trigger prevents arbitrary ownership reassignment
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`UPDATE public.custom_card_templates SET owner_user_id = '${USER_ADMIN}' WHERE id = '${privTplId}'`),
      ),
    ).rejects.toThrow(/ownership transfer is not permitted/i);

    // 4. Org Editor can create an organization template; Org Viewer can read it but cannot modify or delete it
    const orgRes = await asUser(USER_EDITOR, (tx) =>
      tx.query<{ id: string }>(`
        INSERT INTO public.custom_card_templates (
          owner_type, organization_id, created_by_user_id, name, description,
          category, visibility, design_config
        ) VALUES (
          'organization', '${org1Id}', '${USER_EDITOR}', 'Acme Org Master',
          'Shared corporate layout', 'corporate', 'organization', '${sampleDesign}'::jsonb
        ) RETURNING id
      `),
    );
    const orgTplId = orgRes.rows[0].id;

    const viewerReadOrg = await asUser(USER_VIEWER, (tx) =>
      tx.query(`SELECT id FROM public.custom_card_templates WHERE id = '${orgTplId}'`),
    );
    expect(viewerReadOrg.rows).toHaveLength(1);

    const viewerUpdateOrg = await asUser(USER_VIEWER, (tx) =>
      tx.query(`UPDATE public.custom_card_templates SET name = 'Hijacked' WHERE id = '${orgTplId}'`),
    );
    expect(viewerUpdateOrg.affectedRows).toBe(0);

    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`
          INSERT INTO public.custom_card_templates (
            owner_type, organization_id, created_by_user_id, name, description,
            category, visibility, design_config
          ) VALUES (
            'organization', '${org1Id}', '${USER_VIEWER}', 'Viewer Template',
            'Should fail RLS', 'corporate', 'organization', '${sampleDesign}'::jsonb
          )
        `),
      ),
    ).rejects.toThrow(/row-level security/i);
  });
});
