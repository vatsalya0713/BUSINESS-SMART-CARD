-- Migration 0004: Multi-tenant organizations, memberships, departments, and non-recursive RBAC RLS

CREATE TABLE public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  logo_url TEXT,
  industry TEXT NOT NULL DEFAULT 'Business Services',
  size TEXT NOT NULL DEFAULT '1-10',
  website TEXT,
  brand_color TEXT NOT NULL DEFAULT '#2563EB' CHECK (brand_color ~ '^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$'),
  plan_id TEXT NOT NULL DEFAULT 'free' CHECK (plan_id IN ('free', 'pro', 'business', 'enterprise')),
  seats_limit INTEGER NOT NULL DEFAULT 5 CHECK (seats_limit >= 1),
  owner_user_id UUID NOT NULL REFERENCES auth.users(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'trial', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'editor', 'viewer', 'employee')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'invited', 'suspended')),
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE TABLE public.departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, name)
);

CREATE TABLE public.department_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  department_id UUID NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  membership_id UUID NOT NULL REFERENCES public.organization_memberships(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (department_id, membership_id)
);

CREATE INDEX idx_org_memberships_user ON public.organization_memberships (user_id, organization_id);
CREATE INDEX idx_org_memberships_org ON public.organization_memberships (organization_id, status);
CREATE INDEX idx_departments_org ON public.departments (organization_id);
CREATE INDEX idx_dept_memberships_org ON public.department_memberships (organization_id, membership_id);

CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_org_memberships_updated_at
  BEFORE UPDATE ON public.organization_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_departments_updated_at
  BEFORE UPDATE ON public.departments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- SECURITY DEFINER helpers with pinned search_path prevent infinite RLS recursion across memberships.
CREATE OR REPLACE FUNCTION public.is_org_member(org_id UUID, uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT CASE
    WHEN uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.organization_memberships om
      WHERE om.organization_id = org_id
        AND om.user_id = uid
        AND om.status = 'active'
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.get_org_role(org_id UUID, uid UUID DEFAULT auth.uid())
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT om.role
  FROM public.organization_memberships om
  WHERE om.organization_id = org_id
    AND om.user_id = uid
    AND om.status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_org_role(
  org_id UUID,
  allowed_roles TEXT[],
  uid UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT CASE
    WHEN uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.organization_memberships om
      WHERE om.organization_id = org_id
        AND om.user_id = uid
        AND om.status = 'active'
        AND om.role = ANY(allowed_roles)
    )
  END;
$$;

-- Prevent self-role escalation and ensure department_memberships match organization_id.
CREATE OR REPLACE FUNCTION public.validate_org_membership_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user = 'authenticated' OR current_setting('request.jwt.claim.role', true) = 'authenticated' THEN
    IF TG_OP = 'UPDATE' THEN
      IF NEW.organization_id IS DISTINCT FROM OLD.organization_id OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
        RAISE EXCEPTION 'Cannot reassign membership identity across users or organizations';
      END IF;
      IF NEW.user_id = auth.uid() AND NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Users cannot escalate or modify their own organization role';
      END IF;
      IF NEW.role = 'owner' AND OLD.role <> 'owner' AND NOT public.has_org_role(NEW.organization_id, ARRAY['owner']) THEN
        RAISE EXCEPTION 'Only an existing owner can grant the owner role';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_validate_org_membership_mutation
  BEFORE UPDATE ON public.organization_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_org_membership_mutation();

-- Atomic organization creation assigning the authenticated caller as owner.
CREATE OR REPLACE FUNCTION public.create_organization_with_owner(
  org_name TEXT,
  org_slug TEXT,
  org_brand_color TEXT DEFAULT '#2563EB',
  org_logo_url TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  caller_id UUID := auth.uid();
  new_org_id UUID;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHENTICATED: Authentication required to create an organization';
  END IF;

  INSERT INTO public.organizations (name, slug, brand_color, logo_url, owner_user_id)
  VALUES (trim(org_name), lower(trim(org_slug)), COALESCE(org_brand_color, '#2563EB'), org_logo_url, caller_id)
  RETURNING id INTO new_org_id;

  INSERT INTO public.organization_memberships (organization_id, user_id, role, status, invited_by)
  VALUES (new_org_id, caller_id, 'owner', 'active', caller_id);

  INSERT INTO public.departments (organization_id, name)
  VALUES (new_org_id, 'Leadership')
  ON CONFLICT (organization_id, name) DO NOTHING;

  RETURN new_org_id;
END;
$$;

REVOKE ALL ON FUNCTION public.is_org_member(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_org_role(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_org_role(UUID, TEXT[], UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_organization_with_owner(TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_org_member(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_org_role(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_org_role(UUID, TEXT[], UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_organization_with_owner(TEXT, TEXT, TEXT, TEXT) TO authenticated;

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.department_memberships ENABLE ROW LEVEL SECURITY;

-- Organizations RLS
CREATE POLICY organizations_select_member
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (
    public.is_org_member(id, auth.uid())
    OR owner_user_id = auth.uid()
    OR public.is_platform_admin(auth.uid())
  );

CREATE POLICY organizations_insert_owner
  ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (owner_user_id = auth.uid());

CREATE POLICY organizations_update_admin
  ON public.organizations
  FOR UPDATE
  TO authenticated
  USING (public.has_org_role(id, ARRAY['owner', 'admin'], auth.uid()))
  WITH CHECK (public.has_org_role(id, ARRAY['owner', 'admin'], auth.uid()));

CREATE POLICY organizations_delete_owner
  ON public.organizations
  FOR DELETE
  TO authenticated
  USING (public.has_org_role(id, ARRAY['owner'], auth.uid()));

-- Organization memberships RLS (members can see fellow members of their org; only owner/admin write)
CREATE POLICY org_memberships_select_member
  ON public.organization_memberships
  FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_org_member(organization_id, auth.uid())
    OR public.is_platform_admin(auth.uid())
  );

CREATE POLICY org_memberships_insert_admin
  ON public.organization_memberships
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
    AND role <> 'owner'
  );

CREATE POLICY org_memberships_update_admin
  ON public.organization_memberships
  FOR UPDATE
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid()))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid()));

CREATE POLICY org_memberships_delete_admin
  ON public.organization_memberships
  FOR DELETE
  TO authenticated
  USING (
    public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
    AND role <> 'owner'
  );

-- Departments RLS
CREATE POLICY departments_select_member
  ON public.departments
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

CREATE POLICY departments_write_manager
  ON public.departments
  FOR ALL
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'], auth.uid()))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'], auth.uid()));

-- Department memberships RLS
CREATE POLICY dept_memberships_select_member
  ON public.department_memberships
  FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id, auth.uid()));

CREATE POLICY dept_memberships_write_manager
  ON public.department_memberships
  FOR ALL
  TO authenticated
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'], auth.uid()))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager'], auth.uid()));
