import { getConfiguredServiceProvider, isSupabaseProviderEnabled } from "@/lib/supabase/env";

import { mockServicesBundle, type ServiceProvider, type ServiceRegistry } from "./providers/mock-provider";
import { supabaseBrowserServicesBundle } from "./providers/supabase-browser-provider";

/**
 * Active service provider selector (`NEXT_PUBLIC_SERVICE_PROVIDER`).
 * Strictly client-safe: Server Components and Server Actions use `getServerServices()`.
 */
export const ACTIVE_SERVICE_PROVIDER: ServiceProvider = getConfiguredServiceProvider();

/** Client-safe typed service locator consumed by UI components and shared modules. */
export const services: ServiceRegistry = isSupabaseProviderEnabled()
  ? supabaseBrowserServicesBundle
  : mockServicesBundle;

export const IS_MOCK_DATA = ACTIVE_SERVICE_PROVIDER === "mock";

export type { ServiceProvider, ServiceRegistry };
export type * from "./contracts/index";
export * from "./errors";
