-- Migration 0010: AI Custom Card Studio — Reusable Custom Card Templates
-- Additive table, strict multi-tenant ownership constraints, immutability triggers, and RLS.

CREATE TABLE public.custom_card_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type TEXT NOT NULL CHECK (owner_type IN ('individual', 'organization')),
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  created_by_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 120),
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'luxury',
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'organization')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version >= 1),
  base_renderer_key TEXT NOT NULL DEFAULT 'aurora',
  design_config JSONB NOT NULL,
  preview_storage_path TEXT,
  source_prompt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  archived_at TIMESTAMPTZ,
  CONSTRAINT chk_custom_template_ownership CHECK (
    (owner_type = 'individual' AND owner_user_id IS NOT NULL AND organization_id IS NULL AND visibility = 'private')
    OR
    (owner_type = 'organization' AND owner_user_id IS NULL AND organization_id IS NOT NULL AND visibility = 'organization')
  )
);

CREATE INDEX idx_custom_templates_owner
  ON public.custom_card_templates (owner_user_id, updated_at DESC)
  WHERE owner_user_id IS NOT NULL;

CREATE INDEX idx_custom_templates_org
  ON public.custom_card_templates (organization_id, updated_at DESC)
  WHERE organization_id IS NOT NULL;

CREATE INDEX idx_custom_templates_status
  ON public.custom_card_templates (status, category);

CREATE TRIGGER trg_custom_card_templates_updated_at
  BEFORE UPDATE ON public.custom_card_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_arbitrary_custom_template_ownership_transfer()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.owner_type IS DISTINCT FROM OLD.owner_type
     OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
     OR NEW.organization_id IS DISTINCT FROM OLD.organization_id
     OR NEW.created_by_user_id IS DISTINCT FROM OLD.created_by_user_id THEN
    RAISE EXCEPTION 'Direct custom template ownership transfer is not permitted'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_custom_template_ownership_transfer
  BEFORE UPDATE ON public.custom_card_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_arbitrary_custom_template_ownership_transfer();

ALTER TABLE public.custom_card_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY custom_templates_select_policy
  ON public.custom_card_templates
  FOR SELECT
  TO authenticated
  USING (
    (owner_type = 'individual' AND owner_user_id = auth.uid())
    OR (owner_type = 'organization' AND public.is_org_member(organization_id))
    OR public.is_platform_admin()
  );

CREATE POLICY custom_templates_insert_policy
  ON public.custom_card_templates
  FOR INSERT
  TO authenticated
  WITH CHECK (
    created_by_user_id = auth.uid()
    AND (
      (owner_type = 'individual' AND owner_user_id = auth.uid() AND organization_id IS NULL AND visibility = 'private')
      OR (
        owner_type = 'organization'
        AND owner_user_id IS NULL
        AND visibility = 'organization'
        AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor'])
      )
    )
  );

CREATE POLICY custom_templates_update_policy
  ON public.custom_card_templates
  FOR UPDATE
  TO authenticated
  USING (
    (owner_type = 'individual' AND owner_user_id = auth.uid())
    OR (owner_type = 'organization' AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor']))
    OR public.is_platform_admin()
  )
  WITH CHECK (
    (owner_type = 'individual' AND owner_user_id = auth.uid() AND organization_id IS NULL AND visibility = 'private')
    OR (
      owner_type = 'organization'
      AND owner_user_id IS NULL
      AND visibility = 'organization'
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor'])
    )
    OR public.is_platform_admin()
  );

CREATE POLICY custom_templates_delete_policy
  ON public.custom_card_templates
  FOR DELETE
  TO authenticated
  USING (
    (owner_type = 'individual' AND owner_user_id = auth.uid())
    OR (owner_type = 'organization' AND public.has_org_role(organization_id, ARRAY['owner', 'admin']))
    OR public.is_platform_admin()
  );

REVOKE ALL ON public.custom_card_templates FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.custom_card_templates TO authenticated;
