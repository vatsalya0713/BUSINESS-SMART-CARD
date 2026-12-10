-- Migration 0008: Phase 2C Card Engine Atomic Creation/Publishing RPCs,
-- Immutable Snapshot Protection, and Private Card Media Storage Policies.

-- ============================================================================
-- 1. Enforce immutable published snapshots at the database level
-- ============================================================================
CREATE OR REPLACE FUNCTION public.prevent_published_snapshot_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  RAISE EXCEPTION 'Published card snapshots are immutable and cannot be modified'
    USING ERRCODE = '42501';
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_published_snapshots ON public.card_published_snapshots;
CREATE TRIGGER trg_immutable_published_snapshots
  BEFORE UPDATE ON public.card_published_snapshots
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_published_snapshot_update();

-- ============================================================================
-- 2. Atomic card + initial draft creation RPC
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_card_with_draft(
  p_slug TEXT,
  p_ownership_type TEXT,
  p_organization_id UUID,
  p_assigned_member_id UUID,
  p_name TEXT,
  p_template_id TEXT,
  p_template_version TEXT,
  p_visibility TEXT,
  p_content JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID;
  v_slug TEXT;
  v_card_id UUID;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required to create a card' USING ERRCODE = '42501';
  END IF;

  IF p_ownership_type NOT IN ('individual', 'organization') THEN
    RAISE EXCEPTION 'Invalid ownership type' USING ERRCODE = '23514';
  END IF;

  IF p_visibility NOT IN ('public', 'unlisted', 'private') THEN
    RAISE EXCEPTION 'Invalid visibility setting' USING ERRCODE = '23514';
  END IF;

  IF p_ownership_type = 'organization' THEN
    IF p_organization_id IS NULL THEN
      RAISE EXCEPTION 'Organization ID is required for organization cards' USING ERRCODE = '23514';
    END IF;
    IF NOT public.has_org_role(
      p_organization_id,
      ARRAY['owner', 'admin', 'manager', 'editor'],
      v_uid
    ) THEN
      RAISE EXCEPTION 'Insufficient organization permissions to create cards' USING ERRCODE = '42501';
    END IF;
  END IF;

  v_slug := lower(trim(coalesce(p_slug, '')));
  IF char_length(v_slug) < 3 OR char_length(v_slug) > 60 OR v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' THEN
    RAISE EXCEPTION 'Invalid card slug format' USING ERRCODE = '23514';
  END IF;

  IF EXISTS (SELECT 1 FROM public.business_cards bc WHERE lower(bc.slug) = v_slug)
     OR EXISTS (SELECT 1 FROM public.card_slug_history h WHERE lower(h.slug) = v_slug) THEN
    RAISE EXCEPTION 'Slug is already claimed' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.business_cards (
    slug,
    ownership_type,
    owner_user_id,
    organization_id,
    assigned_member_id,
    name,
    template_id,
    template_version,
    status,
    visibility,
    account_type
  )
  VALUES (
    v_slug,
    p_ownership_type,
    CASE WHEN p_ownership_type = 'individual' THEN v_uid ELSE NULL END,
    CASE WHEN p_ownership_type = 'organization' THEN p_organization_id ELSE NULL END,
    CASE WHEN p_ownership_type = 'organization' THEN p_assigned_member_id ELSE NULL END,
    trim(p_name),
    coalesce(nullif(trim(p_template_id), ''), 'aurora'),
    coalesce(nullif(trim(p_template_version), ''), '1.0.0'),
    'draft',
    p_visibility,
    p_ownership_type
  )
  RETURNING id INTO v_card_id;

  INSERT INTO public.card_drafts (
    card_id,
    revision,
    template_id,
    template_version,
    content
  )
  VALUES (
    v_card_id,
    1,
    coalesce(nullif(trim(p_template_id), ''), 'aurora'),
    coalesce(nullif(trim(p_template_version), ''), '1.0.0'),
    coalesce(p_content, '{}'::jsonb)
  );

  RETURN v_card_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_card_with_draft(TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_card_with_draft(TEXT, TEXT, UUID, UUID, TEXT, TEXT, TEXT, TEXT, JSONB) TO authenticated;

-- ============================================================================
-- 3. Atomic publish RPC creating immutable snapshots + updating publication state
-- ============================================================================
CREATE OR REPLACE FUNCTION public.publish_card_snapshot(
  p_card_id UUID,
  p_expected_revision INTEGER DEFAULT NULL
)
RETURNS SETOF public.card_published_snapshots
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID;
  v_card public.business_cards%ROWTYPE;
  v_draft public.card_drafts%ROWTYPE;
  v_next_ver INTEGER;
  v_snap public.card_published_snapshots%ROWTYPE;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL OR NOT public.can_edit_card(p_card_id, v_uid) THEN
    RAISE EXCEPTION 'Permission denied to publish card' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_card
  FROM public.business_cards bc
  WHERE bc.id = p_card_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card not found' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_draft
  FROM public.card_drafts cd
  WHERE cd.card_id = p_card_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card draft not found' USING ERRCODE = 'P0002';
  END IF;

  IF p_expected_revision IS NOT NULL AND v_draft.revision <> p_expected_revision THEN
    RAISE EXCEPTION 'Draft changed since last load. Refresh before publishing.' USING ERRCODE = '40001';
  END IF;

  SELECT COALESCE(MAX(s.version_number), 0) + 1
  INTO v_next_ver
  FROM public.card_published_snapshots s
  WHERE s.card_id = p_card_id;

  INSERT INTO public.card_published_snapshots (
    card_id,
    slug,
    version_number,
    template_id,
    template_version,
    visibility,
    content,
    published_by
  )
  VALUES (
    p_card_id,
    v_card.slug,
    v_next_ver,
    v_draft.template_id,
    v_draft.template_version,
    v_card.visibility,
    v_draft.content,
    v_uid
  )
  RETURNING * INTO v_snap;

  UPDATE public.business_cards
  SET
    status = 'published',
    published_at = v_snap.published_at,
    template_id = v_draft.template_id,
    template_version = v_draft.template_version
  WHERE id = p_card_id;

  RETURN NEXT v_snap;
  RETURN;
END;
$$;

REVOKE ALL ON FUNCTION public.publish_card_snapshot(UUID, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.publish_card_snapshot(UUID, INTEGER) TO authenticated;

-- ============================================================================
-- 4. Private Card Assets Storage Bucket & Owner/Org Scoped Policies
--    Guarded cleanly so in-memory PGlite (without storage schema) succeeds cleanly.
-- ============================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'storage' AND table_name = 'buckets'
  ) THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES (
      'card-assets',
      'card-assets',
      false,
      2097152,
      ARRAY['image/png', 'image/jpeg', 'image/webp']
    )
    ON CONFLICT (id) DO UPDATE SET
      public = false,
      file_size_limit = 2097152,
      allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp'];

    EXECUTE 'DROP POLICY IF EXISTS card_assets_select_authorized ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS card_assets_insert_authorized ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS card_assets_update_authorized ON storage.objects';
    EXECUTE 'DROP POLICY IF EXISTS card_assets_delete_authorized ON storage.objects';

    EXECUTE $p$
      CREATE POLICY card_assets_select_authorized
        ON storage.objects
        FOR SELECT
        TO authenticated
        USING (
          bucket_id = 'card-assets'
          AND (
            (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text
            OR (
              (storage.foldername(name))[1] = 'orgs'
              AND public.is_org_member(((storage.foldername(name))[2])::uuid, auth.uid())
            )
          )
        )
    $p$;

    EXECUTE $p$
      CREATE POLICY card_assets_insert_authorized
        ON storage.objects
        FOR INSERT
        TO authenticated
        WITH CHECK (
          bucket_id = 'card-assets'
          AND (
            (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text
            OR (
              (storage.foldername(name))[1] = 'orgs'
              AND public.has_org_role(((storage.foldername(name))[2])::uuid, ARRAY['owner','admin','manager','editor'], auth.uid())
            )
          )
        )
    $p$;

    EXECUTE $p$
      CREATE POLICY card_assets_update_authorized
        ON storage.objects
        FOR UPDATE
        TO authenticated
        USING (
          bucket_id = 'card-assets'
          AND (
            (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text
            OR (
              (storage.foldername(name))[1] = 'orgs'
              AND public.has_org_role(((storage.foldername(name))[2])::uuid, ARRAY['owner','admin','manager','editor'], auth.uid())
            )
          )
        )
    $p$;

    EXECUTE $p$
      CREATE POLICY card_assets_delete_authorized
        ON storage.objects
        FOR DELETE
        TO authenticated
        USING (
          bucket_id = 'card-assets'
          AND (
            (storage.foldername(name))[1] = 'users' AND (storage.foldername(name))[2] = auth.uid()::text
            OR (
              (storage.foldername(name))[1] = 'orgs'
              AND public.has_org_role(((storage.foldername(name))[2])::uuid, ARRAY['owner','admin','manager','editor'], auth.uid())
            )
          )
        )
    $p$;
  END IF;
END
$$;
