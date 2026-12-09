import type { ServiceResult } from "@/services/errors";
import type { IntegrationCategory, IntegrationRecord } from "@/types";

export interface IntegrationQuery {
  organizationId?: string;
  category?: IntegrationCategory | "all";
}

export interface ConfigureIntegrationInput {
  endpointUrl?: string;
  label?: string;
}

export interface IntegrationService {
  list(query?: IntegrationQuery): Promise<IntegrationRecord[]>;
  toggle(id: string, enabled: boolean): Promise<ServiceResult<IntegrationRecord>>;
  configure(id: string, input: ConfigureIntegrationInput): Promise<ServiceResult<IntegrationRecord>>;
}
