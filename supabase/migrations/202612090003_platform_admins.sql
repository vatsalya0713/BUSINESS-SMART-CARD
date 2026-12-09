-- Migration 0003: Isolated platform administrator security

CREATE TABLE public.platform_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('super_admin', 'support_admin')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.is_platform_admin(uid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT CASE
    WHEN uid IS NULL THEN false
    ELSE EXISTS (
      SELECT 1 FROM public.platform_admins pa WHERE pa.user_id = uid
    )
  END;
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_platform_admin(UUID) TO authenticated;

ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;

-- Users may only read their own platform_admins record to verify status; zero self-promotion policies exist.
CREATE POLICY platform_admins_select_self
  ON public.platform_admins
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_platform_admin(auth.uid()));

-- Allow platform admins to read profiles for support/moderation workflows.
CREATE POLICY profiles_select_platform_admin
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_platform_admin(auth.uid()));
