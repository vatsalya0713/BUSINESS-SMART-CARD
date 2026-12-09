import type { CurrentUserContext, User } from "@/types";

export interface SessionService {
  /** Returns null when unauthenticated. Phase 2B binds to Supabase Auth session. */
  getCurrentUser(): Promise<User | null>;
  /** Returns enriched user, memberships, active organization, and entitlements context. */
  getCurrentContext(): Promise<CurrentUserContext | null>;
}
