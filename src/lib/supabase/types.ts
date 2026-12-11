export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          avatar_url: string | null;
          phone: string | null;
          country: string;
          language: string;
          account_status: "active" | "invited" | "suspended" | "deactivated";
          onboarding_completed: boolean;
          onboarding_goal: string | null;
          onboarding_category: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          avatar_url?: string | null;
          phone?: string | null;
          country?: string;
          language?: string;
          account_status?: "active" | "invited" | "suspended" | "deactivated";
          onboarding_completed?: boolean;
          onboarding_goal?: string | null;
          onboarding_category?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          full_name?: string;
          email?: string;
          avatar_url?: string | null;
          phone?: string | null;
          country?: string;
          language?: string;
          onboarding_completed?: boolean;
          onboarding_goal?: string | null;
          onboarding_category?: string | null;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      platform_admins: {
        Row: {
          user_id: string;
          role: "super_admin" | "support_admin";
          granted_by: string | null;
          created_at: string;
        };
        Insert: {
          user_id: string;
          role: "super_admin" | "support_admin";
          granted_by?: string | null;
          created_at?: string;
        };
        Update: {
          role?: "super_admin" | "support_admin";
          granted_by?: string | null;
        };
        Relationships: Rel[];
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          industry: string;
          size: string;
          website: string | null;
          brand_color: string;
          plan_id: "free" | "pro" | "business" | "enterprise";
          seats_limit: number;
          owner_user_id: string;
          status: "active" | "trial" | "suspended";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          industry?: string;
          size?: string;
          website?: string | null;
          brand_color?: string;
          plan_id?: "free" | "pro" | "business" | "enterprise";
          seats_limit?: number;
          owner_user_id: string;
          status?: "active" | "trial" | "suspended";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          logo_url?: string | null;
          industry?: string;
          size?: string;
          website?: string | null;
          brand_color?: string;
          plan_id?: "free" | "pro" | "business" | "enterprise";
          seats_limit?: number;
          status?: "active" | "trial" | "suspended";
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      organization_memberships: {
        Row: {
          id: string;
          organization_id: string;
          user_id: string;
          role: "owner" | "admin" | "manager" | "editor" | "viewer" | "employee";
          status: "active" | "invited" | "suspended";
          invited_by: string | null;
          joined_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          user_id: string;
          role: "owner" | "admin" | "manager" | "editor" | "viewer" | "employee";
          status?: "active" | "invited" | "suspended";
          invited_by?: string | null;
          joined_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role?: "owner" | "admin" | "manager" | "editor" | "viewer" | "employee";
          status?: "active" | "invited" | "suspended";
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      departments: {
        Row: {
          id: string;
          organization_id: string;
          name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      department_memberships: {
        Row: {
          id: string;
          organization_id: string;
          department_id: string;
          membership_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          department_id: string;
          membership_id: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: Rel[];
      };
      business_cards: {
        Row: {
          id: string;
          slug: string;
          ownership_type: "individual" | "organization";
          owner_user_id: string | null;
          organization_id: string | null;
          assigned_member_id: string | null;
          name: string;
          template_id: string;
          template_version: string;
          status: "draft" | "published" | "unpublished" | "archived";
          visibility: "public" | "unlisted" | "private";
          account_type: "individual" | "organization";
          created_at: string;
          updated_at: string;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          slug: string;
          ownership_type: "individual" | "organization";
          owner_user_id?: string | null;
          organization_id?: string | null;
          assigned_member_id?: string | null;
          name: string;
          template_id: string;
          template_version?: string;
          status?: "draft" | "published" | "unpublished" | "archived";
          visibility?: "public" | "unlisted" | "private";
          account_type?: "individual" | "organization";
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Update: {
          slug?: string;
          assigned_member_id?: string | null;
          name?: string;
          template_id?: string;
          template_version?: string;
          status?: "draft" | "published" | "unpublished" | "archived";
          visibility?: "public" | "unlisted" | "private";
          updated_at?: string;
          published_at?: string | null;
        };
        Relationships: Rel[];
      };
      card_drafts: {
        Row: {
          card_id: string;
          revision: number;
          template_id: string;
          template_version: string;
          content: Json;
          updated_at: string;
        };
        Insert: {
          card_id: string;
          revision?: number;
          template_id: string;
          template_version?: string;
          content: Json;
          updated_at?: string;
        };
        Update: {
          revision?: number;
          template_id?: string;
          template_version?: string;
          content?: Json;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      card_published_snapshots: {
        Row: {
          id: string;
          card_id: string;
          slug: string;
          version_number: number;
          template_id: string;
          template_version: string;
          visibility: "public" | "unlisted" | "private";
          content: Json;
          published_at: string;
          published_by: string | null;
        };
        Insert: {
          id?: string;
          card_id: string;
          slug: string;
          version_number: number;
          template_id: string;
          template_version: string;
          visibility: "public" | "unlisted" | "private";
          content: Json;
          published_at?: string;
          published_by?: string | null;
        };
        Update: Record<string, never>;
        Relationships: Rel[];
      };
      card_slug_history: {
        Row: {
          slug: string;
          card_id: string;
          retired_at: string;
        };
        Insert: {
          slug: string;
          card_id: string;
          retired_at?: string;
        };
        Update: Record<string, never>;
        Relationships: Rel[];
      };
      user_settings: {
        Row: {
          user_id: string;
          theme: "light" | "dark" | "system";
          default_currency: "INR" | "USD" | "EUR" | "GBP" | "AED";
          language: string;
          timezone: string;
          email_notifications: boolean;
          lead_alerts: boolean;
          weekly_digest: boolean;
          show_powered_by_badge: boolean;
          allow_search_indexing_by_default: boolean;
          share_analytics_with_org_admins: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          theme?: "light" | "dark" | "system";
          default_currency?: "INR" | "USD" | "EUR" | "GBP" | "AED";
          language?: string;
          timezone?: string;
          email_notifications?: boolean;
          lead_alerts?: boolean;
          weekly_digest?: boolean;
          show_powered_by_badge?: boolean;
          allow_search_indexing_by_default?: boolean;
          share_analytics_with_org_admins?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          theme?: "light" | "dark" | "system";
          default_currency?: "INR" | "USD" | "EUR" | "GBP" | "AED";
          language?: string;
          timezone?: string;
          email_notifications?: boolean;
          lead_alerts?: boolean;
          weekly_digest?: boolean;
          show_powered_by_badge?: boolean;
          allow_search_indexing_by_default?: boolean;
          share_analytics_with_org_admins?: boolean;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      organization_invitations: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          invited_name: string | null;
          role: "admin" | "manager" | "editor" | "viewer" | "employee";
          department: string;
          token_hash: string;
          status: "pending" | "accepted" | "expired" | "revoked";
          invited_by: string | null;
          accepted_by: string | null;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          invited_name?: string | null;
          role: "admin" | "manager" | "editor" | "viewer" | "employee";
          department?: string;
          token_hash: string;
          status?: "pending" | "accepted" | "expired" | "revoked";
          invited_by?: string | null;
          accepted_by?: string | null;
          expires_at: string;
          accepted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          status?: "pending" | "accepted" | "expired" | "revoked";
          token_hash?: string;
          expires_at?: string;
          accepted_by?: string | null;
          accepted_at?: string | null;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      contacts: {
        Row: {
          id: string;
          ownership_type: "individual" | "organization";
          owner_user_id: string | null;
          organization_id: string | null;
          business_card_id: string | null;
          name: string;
          email: string | null;
          email_normalized: string | null;
          phone: string | null;
          phone_normalized: string | null;
          company_name: string | null;
          designation: string | null;
          city: string | null;
          notes: string | null;
          tags: string[];
          source: "manual" | "exchanged" | "scanned" | "imported" | "lead";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ownership_type: "individual" | "organization";
          owner_user_id?: string | null;
          organization_id?: string | null;
          business_card_id?: string | null;
          name: string;
          email?: string | null;
          phone?: string | null;
          company_name?: string | null;
          designation?: string | null;
          city?: string | null;
          notes?: string | null;
          tags?: string[];
          source?: "manual" | "exchanged" | "scanned" | "imported" | "lead";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          business_card_id?: string | null;
          name?: string;
          email?: string | null;
          phone?: string | null;
          company_name?: string | null;
          designation?: string | null;
          city?: string | null;
          notes?: string | null;
          tags?: string[];
          source?: "manual" | "exchanged" | "scanned" | "imported" | "lead";
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      leads: {
        Row: {
          id: string;
          business_card_id: string;
          ownership_type: "individual" | "organization";
          owner_user_id: string | null;
          organization_id: string | null;
          contact_id: string | null;
          name: string;
          email: string | null;
          phone: string | null;
          company_name: string | null;
          subject: string | null;
          message: string;
          preferred_contact_method: "phone" | "whatsapp" | "email" | null;
          consent_given: boolean;
          source:
            | "public_website"
            | "enquiry_form"
            | "qr_code"
            | "qr_scan"
            | "nfc_tap"
            | "manual"
            | "referral"
            | "whatsapp"
            | "direct"
            | "other";
          status: "new" | "contacted" | "qualified" | "proposal_sent" | "converted" | "lost";
          priority: "low" | "medium" | "high" | "urgent";
          assigned_member_id: string | null;
          next_follow_up_at: string | null;
          converted_at: string | null;
          lost_reason: string | null;
          dedupe_hash: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          business_card_id: string;
          ownership_type: "individual" | "organization";
          owner_user_id?: string | null;
          organization_id?: string | null;
          contact_id?: string | null;
          name: string;
          email?: string | null;
          phone?: string | null;
          company_name?: string | null;
          subject?: string | null;
          message: string;
          preferred_contact_method?: "phone" | "whatsapp" | "email" | null;
          consent_given?: boolean;
          source?:
            | "public_website"
            | "enquiry_form"
            | "qr_code"
            | "qr_scan"
            | "nfc_tap"
            | "manual"
            | "referral"
            | "whatsapp"
            | "direct"
            | "other";
          status?: "new" | "contacted" | "qualified" | "proposal_sent" | "converted" | "lost";
          priority?: "low" | "medium" | "high" | "urgent";
          assigned_member_id?: string | null;
          next_follow_up_at?: string | null;
          converted_at?: string | null;
          lost_reason?: string | null;
          dedupe_hash?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          contact_id?: string | null;
          name?: string;
          email?: string | null;
          phone?: string | null;
          company_name?: string | null;
          subject?: string | null;
          message?: string;
          preferred_contact_method?: "phone" | "whatsapp" | "email" | null;
          status?: "new" | "contacted" | "qualified" | "proposal_sent" | "converted" | "lost";
          priority?: "low" | "medium" | "high" | "urgent";
          assigned_member_id?: string | null;
          next_follow_up_at?: string | null;
          converted_at?: string | null;
          lost_reason?: string | null;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      lead_notes: {
        Row: {
          id: string;
          lead_id: string;
          author_user_id: string | null;
          author_name: string;
          note: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          author_user_id?: string | null;
          author_name: string;
          note: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          note?: string;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      lead_activities: {
        Row: {
          id: string;
          lead_id: string;
          activity_type:
            | "lead_created"
            | "status_changed"
            | "priority_changed"
            | "assigned"
            | "note_added"
            | "followup_scheduled"
            | "followup_completed"
            | "converted_to_contact"
            | "marked_lost";
          description: string;
          metadata: Json;
          performed_by: string | null;
          performed_by_name: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          activity_type:
            | "lead_created"
            | "status_changed"
            | "priority_changed"
            | "assigned"
            | "note_added"
            | "followup_scheduled"
            | "followup_completed"
            | "converted_to_contact"
            | "marked_lost";
          description: string;
          metadata?: Json;
          performed_by?: string | null;
          performed_by_name?: string | null;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: Rel[];
      };
      lead_followups: {
        Row: {
          id: string;
          lead_id: string;
          assigned_member_id: string | null;
          scheduled_at: string;
          status: "pending" | "completed" | "cancelled";
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lead_id: string;
          assigned_member_id?: string | null;
          scheduled_at: string;
          status?: "pending" | "completed" | "cancelled";
          notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          assigned_member_id?: string | null;
          scheduled_at?: string;
          status?: "pending" | "completed" | "cancelled";
          notes?: string | null;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
      notifications: {
        Row: {
          id: string;
          recipient_user_id: string;
          organization_id: string | null;
          lead_id: string | null;
          title: string;
          body: string;
          category: "lead" | "system" | "team" | "billing" | "admin";
          href: string | null;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_user_id: string;
          organization_id?: string | null;
          lead_id?: string | null;
          title: string;
          body?: string;
          category?: "lead" | "system" | "team" | "billing" | "admin";
          href?: string | null;
          read?: boolean;
          created_at?: string;
        };
        Update: {
          read?: boolean;
        };
        Relationships: Rel[];
      };
      custom_card_templates: {
        Row: {
          id: string;
          owner_type: "individual" | "organization";
          owner_user_id: string | null;
          organization_id: string | null;
          created_by_user_id: string;
          name: string;
          description: string;
          category: string;
          visibility: "private" | "organization";
          status: "active" | "archived";
          version: number;
          schema_version: number;
          base_renderer_key: string;
          design_config: Json;
          preview_storage_path: string | null;
          source_prompt: string | null;
          created_at: string;
          updated_at: string;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          owner_type: "individual" | "organization";
          owner_user_id?: string | null;
          organization_id?: string | null;
          created_by_user_id: string;
          name: string;
          description?: string;
          category?: string;
          visibility?: "private" | "organization";
          status?: "active" | "archived";
          version?: number;
          schema_version?: number;
          base_renderer_key?: string;
          design_config: Json;
          preview_storage_path?: string | null;
          source_prompt?: string | null;
          created_at?: string;
          updated_at?: string;
          archived_at?: string | null;
        };
        Update: {
          name?: string;
          description?: string;
          category?: string;
          status?: "active" | "archived";
          version?: number;
          schema_version?: number;
          base_renderer_key?: string;
          design_config?: Json;
          preview_storage_path?: string | null;
          archived_at?: string | null;
          updated_at?: string;
        };
        Relationships: Rel[];
      };
    };
    Views: {
      public_published_cards: {
        Row: {
          card_id: string;
          slug: string;
          template_id: string;
          template_version: string;
          visibility: "public" | "unlisted";
          account_type: "individual" | "organization";
          name: string;
          content: Json;
          published_at: string;
        };
        Relationships: Rel[];
      };
    };
    Functions: {
      is_platform_admin: {
        Args: { uid?: string };
        Returns: boolean;
      };
      is_org_member: {
        Args: { org_id: string; uid?: string };
        Returns: boolean;
      };
      get_org_role: {
        Args: { org_id: string; uid?: string };
        Returns: string | null;
      };
      has_org_role: {
        Args: { org_id: string; allowed_roles: string[]; uid?: string };
        Returns: boolean;
      };
      create_organization_with_owner: {
        Args: {
          org_name: string;
          org_slug: string;
          org_brand_color?: string;
          org_logo_url?: string | null;
        };
        Returns: string;
      };
      check_slug_available: {
        Args: {
          p_slug: string;
          p_exclude_card_id?: string | null;
        };
        Returns: boolean;
      };
      update_card_slug: {
        Args: {
          p_card_id: string;
          p_new_slug: string;
        };
        Returns: string;
      };
      accept_organization_invitation: {
        Args: {
          p_token_hash: string;
        };
        Returns: string;
      };
      create_card_with_draft: {
        Args: {
          p_slug: string;
          p_ownership_type: "individual" | "organization";
          p_organization_id: string | null;
          p_assigned_member_id: string | null;
          p_name: string;
          p_template_id: string;
          p_template_version: string;
          p_visibility: "public" | "unlisted" | "private";
          p_content: Json;
        };
        Returns: string;
      };
      publish_card_snapshot: {
        Args: {
          p_card_id: string;
          p_expected_revision?: number | null;
        };
        Returns: Database["public"]["Tables"]["card_published_snapshots"]["Row"][];
      };
      submit_public_card_enquiry: {
        Args: {
          p_card_slug: string;
          p_name: string;
          p_email?: string | null;
          p_phone?: string | null;
          p_company_name?: string | null;
          p_subject?: string | null;
          p_message?: string | null;
          p_preferred_contact_method?: string | null;
          p_consent_given?: boolean;
          p_source?: string;
          p_dedupe_hash?: string | null;
        };
        Returns: {
          lead_id: string;
          created_at: string;
        }[];
      };
    };
  };
}
