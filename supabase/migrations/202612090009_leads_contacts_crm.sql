-- Migration 0009: Phase 2D Real Lead Management, Contacts & Mini CRM
-- Additive schema, strict multi-tenant RLS, cross-org FK consistency,
-- in-app lead notifications, and narrowly scoped public enquiry RPC.

-- ============================================================================
-- 1. Contacts Table (Individual or Organization Scoped, Dedupe-Indexed)
-- ============================================================================
CREATE TABLE public.contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ownership_type TEXT NOT NULL CHECK (ownership_type IN ('individual', 'organization')),
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  business_card_id UUID REFERENCES public.business_cards(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  email TEXT,
  email_normalized TEXT GENERATED ALWAYS AS (
    NULLIF(lower(trim(coalesce(email, ''))), '')
  ) STORED,
  phone TEXT,
  phone_normalized TEXT GENERATED ALWAYS AS (
    NULLIF(regexp_replace(coalesce(phone, ''), '[^0-9+]', '', 'g'), '')
  ) STORED,
  company_name TEXT,
  designation TEXT,
  city TEXT,
  notes TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  source TEXT NOT NULL DEFAULT 'manual'
    CHECK (source IN ('manual', 'exchanged', 'scanned', 'imported', 'lead')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_contacts_ownership CHECK (
    (ownership_type = 'individual' AND owner_user_id IS NOT NULL AND organization_id IS NULL)
    OR
    (ownership_type = 'organization' AND owner_user_id IS NULL AND organization_id IS NOT NULL)
  )
);

CREATE INDEX idx_contacts_owner ON public.contacts (owner_user_id, created_at DESC) WHERE owner_user_id IS NOT NULL;
CREATE INDEX idx_contacts_org ON public.contacts (organization_id, created_at DESC) WHERE organization_id IS NOT NULL;
CREATE INDEX idx_contacts_card ON public.contacts (business_card_id) WHERE business_card_id IS NOT NULL;
CREATE INDEX idx_contacts_owner_email ON public.contacts (owner_user_id, email_normalized)
  WHERE owner_user_id IS NOT NULL AND email_normalized IS NOT NULL;
CREATE INDEX idx_contacts_owner_phone ON public.contacts (owner_user_id, phone_normalized)
  WHERE owner_user_id IS NOT NULL AND phone_normalized IS NOT NULL;
CREATE INDEX idx_contacts_org_email ON public.contacts (organization_id, email_normalized)
  WHERE organization_id IS NOT NULL AND email_normalized IS NOT NULL;
CREATE INDEX idx_contacts_org_phone ON public.contacts (organization_id, phone_normalized)
  WHERE organization_id IS NOT NULL AND phone_normalized IS NOT NULL;

CREATE TRIGGER trg_contacts_updated_at
  BEFORE UPDATE ON public.contacts
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 2. Leads Pipeline Table
-- ============================================================================
CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_card_id UUID NOT NULL REFERENCES public.business_cards(id) ON DELETE CASCADE,
  ownership_type TEXT NOT NULL CHECK (ownership_type IN ('individual', 'organization')),
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  contact_id UUID REFERENCES public.contacts(id) ON DELETE SET NULL,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  email TEXT,
  phone TEXT,
  company_name TEXT,
  subject TEXT,
  message TEXT NOT NULL CHECK (char_length(trim(message)) >= 1),
  preferred_contact_method TEXT
    CHECK (preferred_contact_method IS NULL OR preferred_contact_method IN ('phone', 'whatsapp', 'email')),
  consent_given BOOLEAN NOT NULL DEFAULT false,
  source TEXT NOT NULL DEFAULT 'public_website'
    CHECK (source IN (
      'public_website', 'enquiry_form', 'qr_code', 'qr_scan',
      'nfc_tap', 'manual', 'referral', 'whatsapp', 'direct', 'other'
    )),
  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'qualified', 'proposal_sent', 'converted', 'lost')),
  priority TEXT NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  assigned_member_id UUID REFERENCES public.organization_memberships(id) ON DELETE SET NULL,
  next_follow_up_at TIMESTAMPTZ,
  converted_at TIMESTAMPTZ,
  lost_reason TEXT,
  dedupe_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_leads_ownership CHECK (
    (ownership_type = 'individual' AND owner_user_id IS NOT NULL AND organization_id IS NULL AND assigned_member_id IS NULL)
    OR
    (ownership_type = 'organization' AND owner_user_id IS NULL AND organization_id IS NOT NULL)
  ),
  CONSTRAINT fk_leads_assigned_member_same_org FOREIGN KEY (organization_id, assigned_member_id)
    REFERENCES public.organization_memberships (organization_id, id)
    ON DELETE SET NULL (assigned_member_id)
);

CREATE INDEX idx_leads_owner_created ON public.leads (owner_user_id, created_at DESC) WHERE owner_user_id IS NOT NULL;
CREATE INDEX idx_leads_org_created ON public.leads (organization_id, created_at DESC) WHERE organization_id IS NOT NULL;
CREATE INDEX idx_leads_card_created ON public.leads (business_card_id, created_at DESC);
CREATE INDEX idx_leads_assigned_member ON public.leads (assigned_member_id) WHERE assigned_member_id IS NOT NULL;
CREATE INDEX idx_leads_status_priority ON public.leads (status, priority, created_at DESC);
CREATE INDEX idx_leads_followup ON public.leads (next_follow_up_at) WHERE next_follow_up_at IS NOT NULL;
CREATE INDEX idx_leads_dedupe ON public.leads (business_card_id, dedupe_hash, created_at DESC)
  WHERE dedupe_hash IS NOT NULL;

CREATE TRIGGER trg_leads_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_arbitrary_lead_ownership_transfer()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.business_card_id IS DISTINCT FROM OLD.business_card_id
     OR NEW.ownership_type IS DISTINCT FROM OLD.ownership_type
     OR NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
     OR NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
    RAISE EXCEPTION 'Direct lead ownership or card reassignment is not permitted'
      USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_prevent_lead_ownership_transfer
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_arbitrary_lead_ownership_transfer();

-- ============================================================================
-- 3. Lead Notes, Activity Timeline, Follow-ups, and In-App Notifications
-- ============================================================================
CREATE TABLE public.lead_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  author_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL CHECK (char_length(trim(author_name)) >= 1),
  note TEXT NOT NULL CHECK (char_length(trim(note)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_notes_lead_created ON public.lead_notes (lead_id, created_at DESC);

CREATE TRIGGER trg_lead_notes_updated_at
  BEFORE UPDATE ON public.lead_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.lead_activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL CHECK (
    activity_type IN (
      'lead_created',
      'status_changed',
      'priority_changed',
      'assigned',
      'note_added',
      'followup_scheduled',
      'followup_completed',
      'converted_to_contact',
      'marked_lost'
    )
  ),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 1),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  performed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  performed_by_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_activities_lead_created ON public.lead_activities (lead_id, created_at DESC);

CREATE TABLE public.lead_followups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  assigned_member_id UUID REFERENCES public.organization_memberships(id) ON DELETE SET NULL,
  scheduled_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'completed', 'cancelled')),
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_lead_followups_lead_sched ON public.lead_followups (lead_id, scheduled_at ASC);

CREATE TRIGGER trg_lead_followups_updated_at
  BEFORE UPDATE ON public.lead_followups
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
  lead_id UUID REFERENCES public.leads(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 1),
  body TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'lead'
    CHECK (category IN ('lead', 'system', 'team', 'billing', 'admin')),
  href TEXT,
  read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_recipient ON public.notifications (recipient_user_id, read, created_at DESC);

-- ============================================================================
-- 4. SECURITY DEFINER RBAC Helpers (Pinned search_path, Non-Recursive)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.can_read_lead(target_lead_id UUID, uid UUID DEFAULT auth.uid())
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
      FROM public.leads l
      JOIN public.business_cards bc ON bc.id = l.business_card_id
      WHERE l.id = target_lead_id
        AND (
          (l.ownership_type = 'individual' AND l.owner_user_id = uid)
          OR (
            l.ownership_type = 'organization'
            AND (
              public.has_org_role(
                l.organization_id,
                ARRAY['owner', 'admin', 'manager', 'editor', 'viewer'],
                uid
              )
              OR EXISTS (
                SELECT 1
                FROM public.organization_memberships om
                WHERE om.organization_id = l.organization_id
                  AND om.user_id = uid
                  AND om.status = 'active'
                  AND (om.id = l.assigned_member_id OR om.id = bc.assigned_member_id)
              )
            )
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_edit_lead(target_lead_id UUID, uid UUID DEFAULT auth.uid())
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
      FROM public.leads l
      WHERE l.id = target_lead_id
        AND (
          (l.ownership_type = 'individual' AND l.owner_user_id = uid)
          OR (
            l.ownership_type = 'organization'
            AND (
              public.has_org_role(
                l.organization_id,
                ARRAY['owner', 'admin', 'manager', 'editor'],
                uid
              )
              OR EXISTS (
                SELECT 1
                FROM public.organization_memberships om
                WHERE om.organization_id = l.organization_id
                  AND om.user_id = uid
                  AND om.status = 'active'
                  AND om.id = l.assigned_member_id
              )
            )
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_delete_lead(target_lead_id UUID, uid UUID DEFAULT auth.uid())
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
      FROM public.leads l
      WHERE l.id = target_lead_id
        AND (
          (l.ownership_type = 'individual' AND l.owner_user_id = uid)
          OR (
            l.ownership_type = 'organization'
            AND public.has_org_role(l.organization_id, ARRAY['owner', 'admin'], uid)
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_read_contact(target_contact_id UUID, uid UUID DEFAULT auth.uid())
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
      FROM public.contacts c
      WHERE c.id = target_contact_id
        AND (
          (c.ownership_type = 'individual' AND c.owner_user_id = uid)
          OR (c.ownership_type = 'organization' AND public.is_org_member(c.organization_id, uid))
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_edit_contact(target_contact_id UUID, uid UUID DEFAULT auth.uid())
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
      FROM public.contacts c
      WHERE c.id = target_contact_id
        AND (
          (c.ownership_type = 'individual' AND c.owner_user_id = uid)
          OR (
            c.ownership_type = 'organization'
            AND public.has_org_role(c.organization_id, ARRAY['owner', 'admin', 'manager', 'editor'], uid)
          )
        )
    )
  END;
$$;

CREATE OR REPLACE FUNCTION public.can_notify_for_lead(
  target_lead_id UUID,
  recipient_uid UUID,
  actor_uid UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT CASE
    WHEN actor_uid IS NULL OR recipient_uid IS NULL OR target_lead_id IS NULL THEN false
    ELSE public.can_edit_lead(target_lead_id, actor_uid)
      AND EXISTS (
        SELECT 1
        FROM public.leads l
        WHERE l.id = target_lead_id
          AND (
            (l.ownership_type = 'individual' AND l.owner_user_id = recipient_uid)
            OR (l.ownership_type = 'organization' AND public.is_org_member(l.organization_id, recipient_uid))
          )
      )
  END;
$$;

REVOKE ALL ON FUNCTION public.can_read_lead(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_edit_lead(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_delete_lead(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_read_contact(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_edit_contact(UUID, UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.can_notify_for_lead(UUID, UUID, UUID) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.can_read_lead(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_lead(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_delete_lead(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_read_contact(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_edit_contact(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_notify_for_lead(UUID, UUID, UUID) TO authenticated;

-- ============================================================================
-- 5. Privileges & Strict Row Level Security Policies
-- ============================================================================
REVOKE ALL ON TABLE
  public.contacts,
  public.leads,
  public.lead_notes,
  public.lead_activities,
  public.lead_followups,
  public.notifications
FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.contacts,
  public.leads,
  public.lead_notes,
  public.lead_followups
TO authenticated;

GRANT SELECT, INSERT ON TABLE public.lead_activities TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.notifications TO authenticated;

ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Contacts policies (direct row checks avoid STABLE self-lookup trap during INSERT ... RETURNING)
CREATE POLICY contacts_select_authorized
  ON public.contacts
  FOR SELECT
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (ownership_type = 'organization' AND public.is_org_member(organization_id, auth.uid()))
  );

CREATE POLICY contacts_insert_authorized
  ON public.contacts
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

CREATE POLICY contacts_update_authorized
  ON public.contacts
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

CREATE POLICY contacts_delete_authorized
  ON public.contacts
  FOR DELETE
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
    )
  );

-- Leads policies (inline row-level expressions for SELECT/INSERT/UPDATE/DELETE)
CREATE POLICY leads_select_authorized
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND (
        public.has_org_role(
          organization_id,
          ARRAY['owner', 'admin', 'manager', 'editor', 'viewer'],
          auth.uid()
        )
        OR EXISTS (
          SELECT 1
          FROM public.organization_memberships om
          LEFT JOIN public.business_cards bc ON bc.id = business_card_id
          WHERE om.organization_id = leads.organization_id
            AND om.user_id = auth.uid()
            AND om.status = 'active'
            AND (om.id = leads.assigned_member_id OR om.id = bc.assigned_member_id)
        )
      )
    )
  );

CREATE POLICY leads_insert_authorized
  ON public.leads
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_edit_card(business_card_id, auth.uid())
    AND (
      (ownership_type = 'individual' AND owner_user_id = auth.uid() AND organization_id IS NULL AND assigned_member_id IS NULL)
      OR (
        ownership_type = 'organization'
        AND owner_user_id IS NULL
        AND public.has_org_role(organization_id, ARRAY['owner', 'admin', 'manager', 'editor'], auth.uid())
      )
    )
  );

CREATE POLICY leads_update_authorized
  ON public.leads
  FOR UPDATE
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND (
        public.has_org_role(
          organization_id,
          ARRAY['owner', 'admin', 'manager', 'editor'],
          auth.uid()
        )
        OR EXISTS (
          SELECT 1
          FROM public.organization_memberships om
          WHERE om.organization_id = leads.organization_id
            AND om.user_id = auth.uid()
            AND om.status = 'active'
            AND om.id = leads.assigned_member_id
        )
      )
    )
  )
  WITH CHECK (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND (
        public.has_org_role(
          organization_id,
          ARRAY['owner', 'admin', 'manager', 'editor'],
          auth.uid()
        )
        OR EXISTS (
          SELECT 1
          FROM public.organization_memberships om
          WHERE om.organization_id = leads.organization_id
            AND om.user_id = auth.uid()
            AND om.status = 'active'
            AND om.id = leads.assigned_member_id
        )
      )
    )
  );

CREATE POLICY leads_delete_authorized
  ON public.leads
  FOR DELETE
  TO authenticated
  USING (
    (ownership_type = 'individual' AND owner_user_id = auth.uid())
    OR (
      ownership_type = 'organization'
      AND public.has_org_role(organization_id, ARRAY['owner', 'admin'], auth.uid())
    )
  );

-- Lead notes policies
CREATE POLICY lead_notes_select_authorized
  ON public.lead_notes
  FOR SELECT
  TO authenticated
  USING (public.can_read_lead(lead_id, auth.uid()));

CREATE POLICY lead_notes_insert_authorized
  ON public.lead_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_edit_lead(lead_id, auth.uid())
    AND (author_user_id IS NULL OR author_user_id = auth.uid())
  );

CREATE POLICY lead_notes_update_author
  ON public.lead_notes
  FOR UPDATE
  TO authenticated
  USING (author_user_id = auth.uid() AND public.can_edit_lead(lead_id, auth.uid()))
  WITH CHECK (author_user_id = auth.uid() AND public.can_edit_lead(lead_id, auth.uid()));

CREATE POLICY lead_notes_delete_authorized
  ON public.lead_notes
  FOR DELETE
  TO authenticated
  USING (author_user_id = auth.uid() OR public.can_delete_lead(lead_id, auth.uid()));

-- Lead activity timeline policies (append-only for authorized editors)
CREATE POLICY lead_activities_select_authorized
  ON public.lead_activities
  FOR SELECT
  TO authenticated
  USING (public.can_read_lead(lead_id, auth.uid()));

CREATE POLICY lead_activities_insert_authorized
  ON public.lead_activities
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_edit_lead(lead_id, auth.uid())
    AND (performed_by IS NULL OR performed_by = auth.uid())
  );

-- Lead followups policies
CREATE POLICY lead_followups_select_authorized
  ON public.lead_followups
  FOR SELECT
  TO authenticated
  USING (public.can_read_lead(lead_id, auth.uid()));

CREATE POLICY lead_followups_insert_authorized
  ON public.lead_followups
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_edit_lead(lead_id, auth.uid())
    AND (created_by IS NULL OR created_by = auth.uid())
  );

CREATE POLICY lead_followups_update_authorized
  ON public.lead_followups
  FOR UPDATE
  TO authenticated
  USING (public.can_edit_lead(lead_id, auth.uid()))
  WITH CHECK (public.can_edit_lead(lead_id, auth.uid()));

CREATE POLICY lead_followups_delete_authorized
  ON public.lead_followups
  FOR DELETE
  TO authenticated
  USING (public.can_edit_lead(lead_id, auth.uid()));

-- Notifications policies (strictly scoped per recipient user)
CREATE POLICY notifications_select_own
  ON public.notifications
  FOR SELECT
  TO authenticated
  USING (recipient_user_id = auth.uid());

CREATE POLICY notifications_update_own
  ON public.notifications
  FOR UPDATE
  TO authenticated
  USING (recipient_user_id = auth.uid())
  WITH CHECK (recipient_user_id = auth.uid());

CREATE POLICY notifications_insert_authorized_lead_actor
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.can_notify_for_lead(lead_id, recipient_user_id, auth.uid())
  );

-- ============================================================================
-- 6. Narrowly Scoped Public Card Enquiry RPC
--    Accepts ONLY published public/unlisted cards, prevents duplicates (10m),
--    inherits ownership cleanly, records activity & creates owner/org alerts.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.submit_public_card_enquiry(
  p_card_slug TEXT,
  p_name TEXT,
  p_email TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_company_name TEXT DEFAULT NULL,
  p_subject TEXT DEFAULT NULL,
  p_message TEXT DEFAULT NULL,
  p_preferred_contact_method TEXT DEFAULT NULL,
  p_consent_given BOOLEAN DEFAULT true,
  p_source TEXT DEFAULT 'public_website',
  p_dedupe_hash TEXT DEFAULT NULL
)
RETURNS TABLE (
  lead_id UUID,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_slug TEXT;
  v_card public.business_cards%ROWTYPE;
  v_clean_name TEXT;
  v_clean_message TEXT;
  v_source TEXT;
  v_method TEXT;
  v_hash TEXT;
  v_lead_id UUID;
  v_created TIMESTAMPTZ;
BEGIN
  v_slug := lower(trim(coalesce(p_card_slug, '')));
  v_clean_name := trim(coalesce(p_name, ''));
  v_clean_message := trim(coalesce(p_message, ''));

  IF char_length(v_slug) < 1 OR char_length(v_clean_name) < 2 OR char_length(v_clean_message) < 4 THEN
    RAISE EXCEPTION 'Invalid enquiry fields' USING ERRCODE = '23514';
  END IF;

  IF p_consent_given IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Consent is required before submitting an enquiry' USING ERRCODE = '23514';
  END IF;

  SELECT bc.*
  INTO v_card
  FROM public.business_cards bc
  WHERE lower(bc.slug) = v_slug
    AND bc.status = 'published'
    AND bc.visibility IN ('public', 'unlisted')
  LIMIT 1;

  IF NOT FOUND THEN
    SELECT bc.*
    INTO v_card
    FROM public.card_slug_history h
    JOIN public.business_cards bc ON bc.id = h.card_id
    WHERE lower(h.slug) = v_slug
      AND bc.status = 'published'
      AND bc.visibility IN ('public', 'unlisted')
    LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Card is unavailable for enquiries' USING ERRCODE = 'P0002';
  END IF;

  v_source := CASE
    WHEN p_source IN (
      'public_website', 'enquiry_form', 'qr_code', 'qr_scan',
      'nfc_tap', 'manual', 'referral', 'whatsapp', 'direct', 'other'
    ) THEN p_source
    ELSE 'public_website'
  END;

  v_method := CASE
    WHEN p_preferred_contact_method IN ('phone', 'whatsapp', 'email') THEN p_preferred_contact_method
    ELSE NULL
  END;

  v_hash := coalesce(
    nullif(trim(coalesce(p_dedupe_hash, '')), ''),
    md5(
      v_card.id::text || '|' ||
      lower(trim(coalesce(p_email, p_phone, v_clean_name))) || '|' ||
      lower(v_clean_message)
    )
  );

  IF EXISTS (
    SELECT 1
    FROM public.leads l
    WHERE l.business_card_id = v_card.id
      AND l.dedupe_hash = v_hash
      AND l.created_at > now() - interval '10 minutes'
  ) THEN
    RAISE EXCEPTION 'Duplicate enquiry submitted recently' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.leads (
    business_card_id,
    ownership_type,
    owner_user_id,
    organization_id,
    assigned_member_id,
    name,
    email,
    phone,
    company_name,
    subject,
    message,
    preferred_contact_method,
    consent_given,
    source,
    status,
    priority,
    dedupe_hash
  )
  VALUES (
    v_card.id,
    v_card.ownership_type,
    v_card.owner_user_id,
    v_card.organization_id,
    v_card.assigned_member_id,
    v_clean_name,
    NULLIF(trim(coalesce(p_email, '')), ''),
    NULLIF(trim(coalesce(p_phone, '')), ''),
    NULLIF(trim(coalesce(p_company_name, '')), ''),
    NULLIF(trim(coalesce(p_subject, '')), ''),
    v_clean_message,
    v_method,
    true,
    v_source,
    'new',
    'medium',
    v_hash
  )
  RETURNING id, public.leads.created_at INTO v_lead_id, v_created;

  INSERT INTO public.lead_activities (
    lead_id,
    activity_type,
    description,
    metadata,
    performed_by,
    performed_by_name
  )
  VALUES (
    v_lead_id,
    'lead_created',
    format('New enquiry submitted from %s (%s)', v_card.name, replace(v_source, '_', ' ')),
    jsonb_build_object('source', v_source, 'cardSlug', v_card.slug),
    NULL,
    v_clean_name
  );

  IF v_card.ownership_type = 'individual' AND v_card.owner_user_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      recipient_user_id,
      organization_id,
      lead_id,
      title,
      body,
      category,
      href
    )
    VALUES (
      v_card.owner_user_id,
      NULL,
      v_lead_id,
      format('New lead: %s', v_clean_name),
      format('%s sent an enquiry on %s', v_clean_name, v_card.name),
      'lead',
      format('/dashboard/leads/%s', v_lead_id)
    );
  ELSIF v_card.ownership_type = 'organization' AND v_card.organization_id IS NOT NULL THEN
    INSERT INTO public.notifications (
      recipient_user_id,
      organization_id,
      lead_id,
      title,
      body,
      category,
      href
    )
    SELECT DISTINCT
      om.user_id,
      v_card.organization_id,
      v_lead_id,
      format('New lead: %s', v_clean_name),
      format('%s sent an enquiry on %s', v_clean_name, v_card.name),
      'lead',
      format('/dashboard/leads/%s', v_lead_id)
    FROM public.organization_memberships om
    WHERE om.organization_id = v_card.organization_id
      AND om.status = 'active'
      AND (
        om.role IN ('owner', 'admin', 'manager')
        OR (v_card.assigned_member_id IS NOT NULL AND om.id = v_card.assigned_member_id)
      );
  END IF;

  RETURN QUERY SELECT v_lead_id, v_created;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_public_card_enquiry(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT
) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.submit_public_card_enquiry(
  TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TEXT
) TO anon, authenticated;
