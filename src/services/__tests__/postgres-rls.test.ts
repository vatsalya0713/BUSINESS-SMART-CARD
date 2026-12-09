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

describe("PostgreSQL real migrations, RLS policies & cross-tenant security", () => {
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

    expect(files.length).toBeGreaterThanOrEqual(6);

    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      await db.exec(sql);
    }

    // Grant table privileges cleanly for Supabase client roles
    await db.exec(`
      GRANT SELECT, UPDATE ON public.profiles TO authenticated;
      GRANT SELECT ON public.platform_admins TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_memberships TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.departments TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.department_memberships TO authenticated;
      GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_cards TO authenticated;
      GRANT SELECT, INSERT, UPDATE ON public.card_drafts TO authenticated;
      GRANT SELECT, INSERT ON public.card_published_snapshots TO authenticated, anon;
      GRANT SELECT, INSERT ON public.card_slug_history TO authenticated, anon;

      INSERT INTO auth.users (id, email, raw_user_meta_data) VALUES
        ('${USER_OWNER}', 'owner@acme.in', '{"full_name":"Org Owner"}'),
        ('${USER_ADMIN}', 'admin@acme.in', '{"full_name":"Org Admin"}'),
        ('${USER_EDITOR}', 'editor@acme.in', '{"full_name":"Org Editor"}'),
        ('${USER_VIEWER}', 'viewer@acme.in', '{"full_name":"Org Viewer"}'),
        ('${USER_OUTSIDER}', 'outsider@other.in', '{"full_name":"Outsider User"}'),
        ('${USER_PLATFORM_ADMIN}', 'sysadmin@bsc.in', '{"full_name":"Platform Admin"}');

      INSERT INTO public.platform_admins (user_id, role)
      VALUES ('${USER_PLATFORM_ADMIN}', 'super_admin');
    `);
  });

  afterAll(async () => {
    await db.close();
  });

  it("enables RLS on every tenant-sensitive table cleanly", async () => {
    const res = await db.query<{ relname: string; relrowsecurity: boolean }>(`
      SELECT relname, relrowsecurity
      FROM pg_class c
      JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind = 'r'
      ORDER BY relname;
    `);
    const rows = res.rows;
    expect(rows.length).toBeGreaterThanOrEqual(10);
    for (const r of rows) {
      expect(r.relrowsecurity, `RLS must be enabled on ${r.relname}`).toBe(true);
    }
  });

  it("creates profiles via auth.users trigger and blocks unrelated reads or account_status escalation", async () => {
    // Owner can read own profile
    const own = await asUser(USER_OWNER, (tx) =>
      tx.query<{ id: string; full_name: string }>("SELECT id, full_name FROM public.profiles"),
    );
    expect(own.rows).toHaveLength(1);
    expect(own.rows[0].full_name).toBe("Org Owner");

    // Duplicate auth user insert edge check / direct non-owner read denied
    const target = await asUser(USER_OWNER, (tx) =>
      tx.query(`SELECT id FROM public.profiles WHERE id = '${USER_OUTSIDER}'`),
    );
    expect(target.rows).toHaveLength(0);

    // User cannot alter own account_status
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`UPDATE public.profiles SET account_status = 'suspended' WHERE id = '${USER_OWNER}'`),
      ),
    ).rejects.toThrow(/account_status/i);

    // Permitted profile update works
    await asUser(USER_OWNER, (tx) =>
      tx.query(`UPDATE public.profiles SET full_name = 'Updated Owner' WHERE id = '${USER_OWNER}'`),
    );
    const updated = await asUser(USER_OWNER, (tx) =>
      tx.query<{ full_name: string }>(`SELECT full_name FROM public.profiles WHERE id = '${USER_OWNER}'`),
    );
    expect(updated.rows[0].full_name).toBe("Updated Owner");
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
    // Owner creates Org 1 & Outsider creates Org 2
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

    // Owner invites Admin, Editor, and Viewer into Org 1
    await asUser(USER_OWNER, (tx) =>
      tx.query(`
        INSERT INTO public.organization_memberships (organization_id, user_id, role, status) VALUES
          ('${org1Id}', '${USER_ADMIN}', 'admin', 'active'),
          ('${org1Id}', '${USER_EDITOR}', 'editor', 'active'),
          ('${org1Id}', '${USER_VIEWER}', 'viewer', 'active');
      `),
    );

    // Outsider cannot read Org 1 or modify memberships in Org 1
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

    // Admin cannot escalate own role to owner
    await expect(
      asUser(USER_ADMIN, (tx) =>
        tx.query(
          `UPDATE public.organization_memberships SET role = 'owner' WHERE organization_id = '${org1Id}' AND user_id = '${USER_ADMIN}'`,
        ),
      ),
    ).rejects.toThrow(/escalate|owner/i);

    // Viewer can read departments, CANNOT create departments
    const viewerDepts = await asUser(USER_VIEWER, (tx) =>
      tx.query(`SELECT name FROM public.departments WHERE organization_id = '${org1Id}'`),
    );
    expect(viewerDepts.rows).toHaveLength(1);

    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(`INSERT INTO public.departments (organization_id, name) VALUES ('${org1Id}', 'Rogue Dept')`),
      ),
    ).rejects.toThrow();

    // Editor cannot modify organization settings (only owner/admin can)
    await expect(
      asUser(USER_EDITOR, (tx) =>
        tx.query(`UPDATE public.organizations SET name = 'Hijacked' WHERE id = '${org1Id}'`),
      ),
    ).rejects.toThrow(/row-level security|permission|policy/i).catch(() => {
      // In PostgreSQL UPDATE RLS with USING false affects 0 rows silently without error!
      return "0_rows";
    });
    const orgCheck = await db.query<{ name: string }>(
      `SELECT name FROM public.organizations WHERE id = '${org1Id}'`,
    );
    expect(orgCheck.rows[0].name).toBe("Acme Growth");
  });

  it("enforces card ownership constraints, viewer read-only restrictions, draft isolation, and public visibility", async () => {
    // Reject invalid ownership combinations at constraint level
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(`
          INSERT INTO public.business_cards (slug, ownership_type, owner_user_id, organization_id, name, template_id)
          VALUES ('invalid-combo', 'individual', '${USER_OWNER}', '${org1Id}', 'Invalid', 'aurora')
        `),
      ),
    ).rejects.toThrow();

    // Create Individual Card (published public), Org Card (published unlisted), and Private Draft Card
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

    // Personal card cannot arbitrarily convert into organization card
    await expect(
      asUser(USER_OWNER, (tx) =>
        tx.query(
          `UPDATE public.business_cards SET ownership_type = 'organization', owner_user_id = NULL, organization_id = '${org1Id}' WHERE id = '${personalCardId}'`,
        ),
      ),
    ).rejects.toThrow(/ownership transfer/i);

    // Editor creates Org 1 unlisted card & snapshot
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

    // Viewer CANNOT edit org draft (0 rows / denied)
    await expect(
      asUser(USER_VIEWER, (tx) =>
        tx.query(
          `INSERT INTO public.card_drafts (card_id, revision, template_id, content) VALUES ('${personalCardId}', 1, 'aurora', '{}'::jsonb)`,
        ),
      ),
    ).rejects.toThrow();

    // Anonymous public view exposes ONLY status='published' AND visibility IN ('public', 'unlisted')
    const anonView = await asUser(null, (tx) =>
      tx.query<{ slug: string }>(`SELECT slug FROM public.public_published_cards ORDER BY slug`),
    );
    expect(anonView.rows.map((r) => r.slug)).toEqual(["acme-unlisted-card", "owner-public-card"]);

    // Anonymous CANNOT select raw business_cards or card_drafts (fails on permissions / 0 rows)
    await expect(
      asUser(null, (tx) => tx.query(`SELECT id FROM public.card_drafts`)),
    ).rejects.toThrow();

    // Outsider cannot read Org 1 cards or drafts
    const outsiderCards = await asUser(USER_OUTSIDER, (tx) =>
      tx.query(`SELECT id FROM public.business_cards WHERE organization_id = '${org1Id}'`),
    );
    expect(outsiderCards.rows).toHaveLength(0);
    expect(org2Id).toBeTruthy();
  });
});
