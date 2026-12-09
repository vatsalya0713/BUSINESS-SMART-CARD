import { configureIntegrationSchema, toggleIntegrationSchema } from "@/lib/validations";
import { errResult, okResult } from "@/services/errors";
import type { IntegrationRecord } from "@/types";

import type { IntegrationService } from "../contracts/integration.contract";

const clone = <T,>(v: T): T => structuredClone(v);

const integrationStore: IntegrationRecord[] = [
  {
    id: "int_webhook",
    key: "webhooks",
    name: "Outbound Webhooks",
    category: "crm",
    description: "Send signed JSON payloads whenever a lead is submitted or a card is viewed.",
    enabled: false,
    configured: false,
  },
  {
    id: "int_hubspot",
    key: "hubspot",
    name: "HubSpot CRM",
    category: "crm",
    description: "Automatically push captured card enquiries into HubSpot contacts & deals.",
    enabled: false,
    configured: false,
  },
  {
    id: "int_zoho",
    key: "zoho_crm",
    name: "Zoho CRM",
    category: "crm",
    description: "Sync Indian & global card leads directly to Zoho CRM Leads module.",
    enabled: true,
    configured: true,
    endpointSummary: "zohoapis.in/***8f2a",
    updatedAt: "2026-12-01T10:00:00+05:30",
  },
  {
    id: "int_sheets",
    key: "google_sheets",
    name: "Google Sheets",
    category: "crm",
    description: "Append every new card enquiry row automatically to a spreadsheet.",
    enabled: false,
    configured: false,
  },
  {
    id: "int_whatsapp",
    key: "whatsapp_cloud",
    name: "WhatsApp Business Cloud",
    category: "messaging",
    description: "Send automated welcome templates when a visitor shares their contact.",
    enabled: false,
    configured: false,
  },
  {
    id: "int_ga4",
    key: "google_analytics",
    name: "Google Analytics 4",
    category: "analytics",
    description: "Track public card views and CTA clicks inside your GA4 property.",
    enabled: false,
    configured: false,
  },
  {
    id: "int_calendly",
    key: "calendly",
    name: "Calendly",
    category: "calendar",
    description: "Embed one-tap consultation booking links on cards.",
    enabled: false,
    configured: false,
  },
];

export const mockIntegrationService = {
  async list(query = {}) {
    return clone(
      integrationStore.filter(
        (item) => !query.category || query.category === "all" || item.category === query.category,
      ),
    );
  },

  async toggle(id, enabled) {
    const parsed = toggleIntegrationSchema.safeParse({ enabled });
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", "Invalid integration state.");
    }
    const idx = integrationStore.findIndex((i) => i.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Integration not found.");
    integrationStore[idx] = {
      ...integrationStore[idx],
      enabled: parsed.data.enabled,
      updatedAt: new Date().toISOString(),
    };
    return okResult(clone(integrationStore[idx]));
  },

  async configure(id, input) {
    const parsed = configureIntegrationSchema.safeParse(input);
    if (!parsed.success) {
      return errResult("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid integration config.");
    }
    const idx = integrationStore.findIndex((i) => i.id === id);
    if (idx === -1) return errResult("NOT_FOUND", "Integration not found.");
    const masked = parsed.data.endpointUrl
      ? `${new URL(parsed.data.endpointUrl).hostname}/***configured`
      : integrationStore[idx].endpointSummary;
    integrationStore[idx] = {
      ...integrationStore[idx],
      configured: true,
      endpointSummary: masked,
      updatedAt: new Date().toISOString(),
    };
    return okResult(clone(integrationStore[idx]));
  },
} satisfies IntegrationService;
