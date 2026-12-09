-- Migration 0005: Canonical card tables, strict ownership constraints, and draft/published isolation

CREATE TABLE public.business_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  ownership_type TEXT NOT NULL CHECK (ownership_type IN ('individual', 'organization')),
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  assigned_member_id UUID REFERENCES public.organization_memberships(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  template_id TEXT NOT NULL DEFAULT 'aurora',
  template_version TEXT NOT NULL DEFAULT '1.0.0',
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'unpublished', 'archived')),
  visibility TEXT NOT NULL DEFAULT 'public'
    CHECK (visibility IN ('public', 'unlisted', 'private')),
  account_type TEXT NOT NULL DEFAULT 'individual'
    CHECK (account_type IN ('individual', 'organization')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at TIMESTAMPTZ,
  CONSTRAINT chk_business_card_ownership CHECK (
    (ownership_type = 'individual' AND owner_user_id IS NOT NULL AND organization_id IS NULL AND assigned_member_id IS NULL)
    OR
    (ownership_type = 'organization' AND owner_user_id IS NULL AND organization_id IS NOT NULL)
  )
);

CREATE TABLE public.card_drafts (
  card_id UUID PRIMARY KEY REFERENCES public.business_cards(id) ON DELETE CASCADE,
  revision INTEGER NOT NULL DEFAULT 1 CHECK (revision >= 1),
  template_id TEXT NOT NULL DEFAULT 'aurora',
  template_version TEXT NOT NULL DEFAULT '1.0.0',
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.card_published_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.business_cards(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  version_number INTEGER NOT NULL CHECK (version_number >= 1),
  template_id TEXT NOT NULL,
  template_version TEXT NOT NULL,
  visibility TEXT NOT NULL CHECK (visibility IN ('public', 'unlisted', 'private')),
  content JSONB NOT NULL,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE (card_id, version_number)
);

CREATE TABLE public.card_slug_history (
  slug TEXT PRIMARY KEY CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  card_id UUID NOT NULL REFERENCES public.business_cards(id) ON DELETE CASCADE,
  retired_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_business_cards_owner ON public.business_cards (owner_user_id) WHERE owner_user_id IS NOT NULL;
CREATE INDEX idx_business_cards_org ON public.business_cards (organization_id) WHERE organization_id IS NOT NULL;
CREATE INDEX idx_business_cards_public ON public.business_cards (slug) WHERE status = 'published' AND visibility IN ('public', 'unlisted');
CREATE INDEX idx_card_snapshots_card_ver ON public.card_published_snapshots (card_id, version_number DESC);
CREATE INDEX idx_card_slug_history_card ON public.card_slug_history (card_id);

CREATE TRIGGER trg_business_cards_updated_at
  BEFORE UPDATE ON public.business_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_card_drafts_updated_at
  BEFORE UPDATE ON public.card_drafts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Personal cards must never silently convert into organization property or change ownership arbitrarily.
CREATE OR REPLACE FUNCTION public.prevent_arbitrary_card_ownership_transfer()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.ownership_type IS DISTINCT FROM OLD.ownership_type
     OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
     OR NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
    RAISE EXCEPTION 'Direct card ownership transfer is not permitted';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_card_ownership_transfer
  BEFORE UPDATE ON public.business_cards
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_arbitrary_card_ownership_transfer();

-- Helper functions evaluated cleanly in RLS without leaking private ownership columns.
CREATE OR REPLACE FUNCTION public.can_read_card(target_card_id UUID, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_cards bc
    WHERE bc.id = target_card_id
      AND (
        (bc.ownership_type = 'individual' AND bc.owner_user_id = uid)
        OR (bc.ownership_type = 'organization' AND public.is_org_member(bc.organization_id, uid))
        OR public.is_platform_admin(uid)
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_edit_card(target_card_id UUID, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_cards bc
    WHERE bc.id = target_card_id
      AND (
        (bc.ownership_type = 'individual' AND bc.owner_user_id = uid)
        OR (
          bc.ownership_type = 'organization'
          AND public.has_org_role(bc.organization_id, ARRAY['owner', 'admin', 'manager', 'editor'], uid)
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.is_public_published_card(target_card_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_cards bc
    WHERE bc.id = target_card_id
      AND bc.status = 'published'
      AND bc.visibility IN ('public', 'unlisted')
  );
$$;

REVOKE ALL ON FUNCTION public.can_read_card(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_edit_card(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_public_published_card(UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.can_read_card(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_card(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_public_published_card(UUID) TO anon, authenticated;

ALTER TABLE public.business_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_published_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_slug_history ENABLE ROW LEVEL SECURITY;

-- business_cards policies (no anon access to private ownership columns)
CREATE POLICY business_cards_select_authorized
  ON public.business_cards
  FOR SELECT
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (ownership_type = 'organization' AND public.is_org_member(organization_id, auth.uid()))
    OR public.is_platform_admin(auth.uid())
  );

CREATE POLICY business_cards_insert_authorized
  ON public.business_cards
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (ownership_type = 'individual' AND owner_user_id = auth.uid() AND organization_id IS NULL)
    OR (
      ownership_type = 'organization'
      AND owner_user_id IS NULL
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor'], auth.uid())
    )
  );

CREATE POLICY business_cards_update_authorized
  ON public.business_cards
  FOR UPDATE
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor'], auth.uid())
    )
  )
  WITH CHECK (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor'], auth.uid())
    )
  );

CREATE POLICY business_cards_delete_authorized
  ON public.business_cards
  FOR DELETE
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
    )
  );

-- card_drafts policies (never publicly readable)
CREATE POLICY card_drafts_select_authorized
  ON public.card_drafts
  FOR SELECT
  TO authenticated
  USING (public.can_read_card(card_id, auth.uid()));

CREATE POLICY card_drafts_insert_authorized
  ON public.card_drafts
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_edit_card(card_id, auth.uid()));

CREATE POLICY card_drafts_update_authorized
  ON public.card_drafts
  FOR UPDATE
  TO authenticated
  USING (public.can_edit_card(card_id, auth.uid()))
  WITH CHECK (public.can_edit_card(card_id, auth.uid()));

-- card_published_snapshots policies (public access strictly requires published + public/unlisted)
CREATE POLICY card_snapshots_select_public_or_owner
  ON public.card_published_snapshots
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_public_published_card(card_id)
    OR (auth.uid() IS NOT NULL AND public.can_read_card(card_id, auth.uid()))
  );

CREATE POLICY card_snapshots_insert_authorized
  ON public.card_published_snapshots
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_edit_card(card_id, auth.uid()));

-- card_slug_history policies (redirects allowed only for published public/unlisted cards)
CREATE POLICY card_slug_history_select_public_or_owner
  ON public.card_slug_history
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_public_published_card(card_id)
    OR (auth.uid() IS NOT NULL AND public.can_read_card(card_id, auth.uid()))
  );

CREATE POLICY card_slug_history_insert_authorized
  ON public.card_slug_history
  FOR INSERT
  TO authenticated
  WITH CHECK (public.can_edit_card(card_id, auth.uid()));
