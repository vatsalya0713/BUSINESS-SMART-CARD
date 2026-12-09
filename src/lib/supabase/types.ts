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
    };
  };
}
