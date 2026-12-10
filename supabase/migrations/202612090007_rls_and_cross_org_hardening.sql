-- Migration 0007: Additive RLS & anon privilege hardening, cross-org composite FKs,
-- per-user settings isolation, atomic slug history RPCs, and persisted organization invitations.

-- ============================================================================
-- 1. Defense-in-depth: Revoke unnecessary privileges from `anon` on private tables
--    Preserve public read-only resolution through `public_published_cards` and
--    retired-slug redirects via `card_slug_history`.
-- ============================================================================
REVOKE ALL ON TABLE
  public.profiles,
  public.platform_admins,
  public.organizations,
  public.organization_memberships,
  public.departments,
  public.department_memberships,
  public.business_cards,
  public.card_drafts,
  public.card_published_snapshots,
  public.card_slug_history
FROM anon;

GRANT SELECT ON TABLE public.card_slug_history TO anon;

-- Ensure `anon` only evaluates `is_public_published_card(card_id)` on `card_slug_history`
-- (never calling `can_read_card`, which is restricted to `authenticated`).
DROP POLICY IF EXISTS card_slug_history_select_public_or_owner ON public.card_slug_history;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'card_slug_history' AND policyname = 'card_slug_history_select_public'
  ) THEN
    CREATE POLICY card_slug_history_select_public
      ON public.card_slug_history
      FOR SELECT
      TO anon, authenticated
      USING (public.is_public_published_card(card_id));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'card_slug_history' AND policyname = 'card_slug_history_select_authorized_reader'
  ) THEN
    CREATE POLICY card_slug_history_select_authorized_reader
      ON public.card_slug_history
      FOR SELECT
      TO authenticated
      USING (public.can_read_card(card_id, auth.uid()));
  END IF;
END
$$;

REVOKE ALL ON public.public_published_cards FROM PUBLIC;
GRANT SELECT ON public.public_published_cards TO anon, authenticated;

-- ============================================================================
-- 2. Cross-organization referential consistency (composite unique + composite FKs)
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_org_memberships_org_id_id'
  ) THEN
    ALTER TABLE public.organization_memberships
      ADD CONSTRAINT uq_org_memberships_org_id_id UNIQUE (organization_id, id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'uq_departments_org_id_id'
  ) THEN
    ALTER TABLE public.departments
      ADD CONSTRAINT uq_departments_org_id_id UNIQUE (organization_id, id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_business_cards_assigned_member_same_org'
  ) THEN
    ALTER TABLE public.business_cards
      ADD CONSTRAINT fk_business_cards_assigned_member_same_org
      FOREIGN KEY (organization_id, assigned_member_id)
      REFERENCES public.organization_memberships (organization_id, id)
      ON DELETE SET NULL (assigned_member_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_dept_memberships_dept_same_org'
  ) THEN
    ALTER TABLE public.department_memberships
      ADD CONSTRAINT fk_dept_memberships_dept_same_org
      FOREIGN KEY (organization_id, department_id)
      REFERENCES public.departments (organization_id, id)
      ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_dept_memberships_member_same_org'
  ) THEN
    ALTER TABLE public.department_memberships
      ADD CONSTRAINT fk_dept_memberships_member_same_org
      FOREIGN KEY (organization_id, membership_id)
      REFERENCES public.organization_memberships (organization_id, id)
      ON DELETE CASCADE;
  END IF;
END
$$;

-- ============================================================================
-- 3. Per-user account preferences and privacy settings (eliminates P1-1)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'system'
    CHECK (theme IN ('light', 'dark', 'system')),
  default_currency TEXT NOT NULL DEFAULT 'INR'
    CHECK (default_currency IN ('INR', 'USD', 'EUR', 'GBP', 'AED')),
  language TEXT NOT NULL DEFAULT 'en'
    CHECK (char_length(trim(language)) BETWEEN 2 AND 16),
  timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata'
    CHECK (char_length(trim(timezone)) BETWEEN 2 AND 64),
  email_notifications BOOLEAN NOT NULL DEFAULT true,
  lead_alerts BOOLEAN NOT NULL DEFAULT true,
  weekly_digest BOOLEAN NOT NULL DEFAULT false,
  show_powered_by_badge BOOLEAN NOT NULL DEFAULT true,
  allow_search_indexing_by_default BOOLEAN NOT NULL DEFAULT true,
  share_analytics_with_org_admins BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_settings FROM anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.user_settings TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_select_own'
  ) THEN
    CREATE POLICY user_settings_select_own
      ON public.user_settings
      FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_insert_own'
  ) THEN
    CREATE POLICY user_settings_insert_own
      ON public.user_settings
      FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_settings' AND policyname = 'user_settings_update_own'
  ) THEN
    CREATE POLICY user_settings_update_own
      ON public.user_settings
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;
END
$$;

-- ============================================================================
-- 4. Case-insensitive slug uniqueness & atomic slug update with history (P2-3)
-- ============================================================================
CREATE UNIQUE INDEX IF NOT EXISTS uq_business_cards_lower_slug
  ON public.business_cards (lower(slug));

CREATE UNIQUE INDEX IF NOT EXISTS uq_card_slug_history_lower_slug
  ON public.card_slug_history (lower(slug));

CREATE OR REPLACE FUNCTION public.check_slug_available(
  p_slug TEXT,
  p_exclude_card_id UUID DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_slug TEXT;
BEGIN
  v_slug := lower(trim(coalesce(p_slug, '')));
  IF v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.business_cards bc
    WHERE lower(bc.slug) = v_slug
      AND (p_exclude_card_id IS NULL OR bc.id <> p_exclude_card_id)
  ) THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.card_slug_history h
    WHERE lower(h.slug) = v_slug
      AND (p_exclude_card_id IS NULL OR h.card_id <> p_exclude_card_id)
  ) THEN
    RETURN false;
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.check_slug_available(TEXT, UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_slug_available(TEXT, UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.update_card_slug(
  p_card_id UUID,
  p_new_slug TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID;
  v_new_slug TEXT;
  v_old_slug TEXT;
  v_status TEXT;
  v_has_snapshot BOOLEAN;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL OR NOT public.can_edit_card(p_card_id, v_uid) THEN
    RAISE EXCEPTION 'Permission denied to update card slug' USING ERRCODE = '42501';
  END IF;

  v_new_slug := lower(trim(coalesce(p_new_slug, '')));
  IF char_length(v_new_slug) < 2 OR v_new_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' THEN
    RAISE EXCEPTION 'Invalid slug format' USING ERRCODE = '23514';
  END IF;

  SELECT bc.slug, bc.status
  INTO v_old_slug, v_status
  FROM public.business_cards bc
  WHERE bc.id = p_card_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card not found' USING ERRCODE = 'P0002';
  END IF;

  IF lower(v_old_slug) = v_new_slug THEN
    RETURN v_old_slug;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.business_cards bc
    WHERE lower(bc.slug) = v_new_slug
      AND bc.id <> p_card_id
  ) THEN
    RAISE EXCEPTION 'Slug is already claimed' USING ERRCODE = '23505';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.card_slug_history h
    WHERE lower(h.slug) = v_new_slug
      AND h.card_id <> p_card_id
  ) THEN
    RAISE EXCEPTION 'Slug is reserved by another card history' USING ERRCODE = '23505';
  END IF;

  -- Allow reclaiming the card's own historical slug cleanly
  DELETE FROM public.card_slug_history h
  WHERE lower(h.slug) = v_new_slug
    AND h.card_id = p_card_id;

  SELECT EXISTS (
    SELECT 1 FROM public.card_published_snapshots s WHERE s.card_id = p_card_id
  ) INTO v_has_snapshot;

  UPDATE public.business_cards
  SET slug = v_new_slug
  WHERE id = p_card_id;

  IF v_status = 'published' OR v_has_snapshot THEN
    INSERT INTO public.card_slug_history (slug, card_id)
    VALUES (lower(v_old_slug), p_card_id)
    ON CONFLICT (slug) DO NOTHING;
  END IF;

  RETURN v_new_slug;
END;
$$;

REVOKE ALL ON FUNCTION public.update_card_slug(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_card_slug(UUID, TEXT) TO authenticated;

-- ============================================================================
-- 5. Organization invitations table & atomic acceptance RPC (P2-4)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.organization_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL CHECK (email = lower(trim(email)) AND char_length(email) >= 3),
  invited_name TEXT,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'editor', 'viewer', 'employee')),
  department TEXT NOT NULL DEFAULT 'General' CHECK (char_length(trim(department)) >= 1),
  token_hash TEXT NOT NULL UNIQUE CHECK (char_length(token_hash) = 64),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'expired', 'revoked')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_org_invitations_pending_email
  ON public.organization_invitations (organization_id, lower(email))
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_org_invitations_org_status
  ON public.organization_invitations (organization_id, status);

DROP TRIGGER IF EXISTS trg_org_invitations_updated_at ON public.organization_invitations;
CREATE TRIGGER trg_org_invitations_updated_at
  BEFORE UPDATE ON public.organization_invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.organization_invitations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.organization_invitations FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.organization_invitations TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'org_invitations_select_authorized'
  ) THEN
    CREATE POLICY org_invitations_select_authorized
      ON public.organization_invitations
      FOR SELECT
      TO authenticated
      USING (public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid()));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'org_invitations_insert_authorized'
  ) THEN
    CREATE POLICY org_invitations_insert_authorized
      ON public.organization_invitations
      FOR INSERT
      TO authenticated
      WITH CHECK (
        public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
        AND (role <> 'admin' OR public.get_org_role(organization_id, auth.uid()) = 'owner')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'org_invitations_update_authorized'
  ) THEN
    CREATE POLICY org_invitations_update_authorized
      ON public.organization_invitations
      FOR UPDATE
      TO authenticated
      USING (public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid()))
      WITH CHECK (
        public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
        AND (role <> 'admin' OR public.get_org_role(organization_id, auth.uid()) = 'owner')
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'organization_invitations' AND policyname = 'org_invitations_delete_authorized'
  ) THEN
    CREATE POLICY org_invitations_delete_authorized
      ON public.organization_invitations
      FOR DELETE
      TO authenticated
      USING (public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid()));
  END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.accept_organization_invitation(p_token_hash TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID;
  v_email TEXT;
  v_inv public.organization_invitations%ROWTYPE;
  v_membership_id UUID;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to accept invitation' USING ERRCODE = '42501';
  END IF;

  IF char_length(trim(coalesce(p_token_hash, ''))) <> 64 THEN
    RAISE EXCEPTION 'Invalid invitation token' USING ERRCODE = '22023';
  END IF;

  SELECT lower(trim(u.email)) INTO v_email
  FROM auth.users u
  WHERE u.id = v_uid;

  SELECT * INTO v_inv
  FROM public.organization_invitations oi
  WHERE oi.token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE = 'P0002';
  END IF;

  IF v_inv.status <> 'pending' THEN
    RAISE EXCEPTION 'Invitation is no longer active' USING ERRCODE = '22023';
  END IF;

  IF v_inv.expires_at <= now() THEN
    UPDATE public.organization_invitations
    SET status = 'expired'
    WHERE id = v_inv.id;
    RAISE EXCEPTION 'Invitation has expired' USING ERRCODE = '22023';
  END IF;

  IF v_email IS NULL OR lower(trim(v_inv.email)) <> v_email THEN
    RAISE EXCEPTION 'Invitation email does not match authenticated user' USING ERRCODE = '42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.organization_id = v_inv.organization_id
      AND om.user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'User is already a member of this organization' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.organization_memberships (
    organization_id,
    user_id,
    role,
    status,
    invited_by
  )
  VALUES (
    v_inv.organization_id,
    v_uid,
    v_inv.role,
    'active',
    v_inv.invited_by
  )
  RETURNING id INTO v_membership_id;

  UPDATE public.organization_invitations
  SET status = 'accepted',
      accepted_by = v_uid,
      accepted_at = now()
  WHERE id = v_inv.id;

  RETURN v_membership_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_organization_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_organization_invitation(TEXT) TO authenticated;
