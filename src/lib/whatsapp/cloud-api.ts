import { publicCardUrl } from "@/config/site";
import { buildCardOgImageUrl, truncateOgText } from "@/lib/og/card-og";
import { normalisePhone } from "@/lib/safe-url";
import type { CardPublicView } from "@/types";

export interface WhatsAppCloudConfigStatus {
  configured: boolean;
  apiVersion: string;
  phoneNumberIdConfigured: boolean;
  accessTokenConfigured: boolean;
  missingVars: ("WHATSAPP_CLOUD_ACCESS_TOKEN" | "WHATSAPP_CLOUD_PHONE_NUMBER_ID")[];
}

export interface WhatsAppCloudImagePayload {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "image";
  image: {
    link: string;
    caption: string;
  };
}

export interface WhatsAppCloudCtaUrlPayload {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "interactive";
  interactive: {
    type: "cta_url";
    header: {
      type: "text";
      text: string;
    };
    body: {
      text: string;
    };
    footer: {
      text: string;
    };
    action: {
      name: "cta_url";
      parameters: {
        display_text: string;
        url: string;
      };
    };
  };
}

export interface WhatsAppCloudTemplatePayload {
  messaging_product: "whatsapp";
  recipient_type: "individual";
  to: string;
  type: "template";
  template: {
    name: string;
    language: {
      code: string;
    };
    components: [
      {
        type: "header";
        parameters: [
          {
            type: "image";
            image: {
              link: string;
            };
          },
        ];
      },
      {
        type: "body";
        parameters: Array<{ type: "text"; text: string }>;
      },
      {
        type: "button";
        sub_type: "url";
        index: "0";
        parameters: [{ type: "text"; text: string }];
      },
    ];
  };
}

/**
 * Checks whether official Meta WhatsApp Cloud API credentials are present in server env.
 * Never returns secret token values.
 */
export function getWhatsAppCloudConfigStatus(
  env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {},
): WhatsAppCloudConfigStatus {
  const token = env.WHATSAPP_CLOUD_ACCESS_TOKEN?.trim() ?? "";
  const phoneId = env.WHATSAPP_CLOUD_PHONE_NUMBER_ID?.trim() ?? "";
  const versionRaw = env.WHATSAPP_CLOUD_API_VERSION?.trim() ?? "";
  const apiVersion = /^v\d+\.\d+$/.test(versionRaw) ? versionRaw : "v21.0";

  const missingVars: WhatsAppCloudConfigStatus["missingVars"] = [];
  if (!token) missingVars.push("WHATSAPP_CLOUD_ACCESS_TOKEN");
  if (!phoneId) missingVars.push("WHATSAPP_CLOUD_PHONE_NUMBER_ID");

  return {
    configured: missingVars.length === 0,
    apiVersion,
    phoneNumberIdConfigured: Boolean(phoneId),
    accessTokenConfigured: Boolean(token),
    missingVars,
  };
}

function normalizeMetaRecipientPhone(rawPhone: string): string {
  const normalized = normalisePhone(rawPhone);
  if (!normalized) {
    throw new Error("Recipient phone number must contain 6 to 15 digits in international format.");
  }
  return normalized.replace(/^\+/, "");
}

/**
 * Builds officially supported Meta WhatsApp Business Cloud API payloads to deliver
 * the published card's Front preview image, Back preview image, and interactive `cta_url`
 * card link within an active 24-hour customer service window.
 * Strictly reads public `CardPublicView` data only.
 */
export function buildWhatsAppCloudCardPayloads(
  card: CardPublicView,
  recipientPhone: string,
  originOverride?: string,
): {
  frontImage: WhatsAppCloudImagePayload;
  backImage: WhatsAppCloudImagePayload;
  interactiveCardLink: WhatsAppCloudCtaUrlPayload;
} {
  const to = normalizeMetaRecipientPhone(recipientPhone);
  const fullName = truncateOgText(card.profile.fullName, 56) || "Digital Business Card";
  const designation = truncateOgText(card.profile.designation, 40);
  const company = truncateOgText(card.business.companyName, 40);
  const roleLine = [designation, company].filter(Boolean).join(" · ");

  const frontImageUrl = buildCardOgImageUrl(card, originOverride, "front");
  const backImageUrl = buildCardOgImageUrl(card, originOverride, "back");
  const cardUrl = publicCardUrl(card.slug, originOverride);

  return {
    frontImage: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "image",
      image: {
        link: frontImageUrl,
        caption: roleLine ? `${fullName} — ${roleLine} (Front)` : `${fullName} (Front)`,
      },
    },
    backImage: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "image",
      image: {
        link: backImageUrl,
        caption: `${fullName} — Contact Details & QR Code (Back)`,
      },
    },
    interactiveCardLink: {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "interactive",
      interactive: {
        type: "cta_url",
        header: {
          type: "text",
          text: truncateOgText(`${fullName}'s Smart Card`, 60),
        },
        body: {
          text: roleLine
            ? `Here is ${fullName}'s Digital Business Card (${roleLine}). Flip the 3D card, save contact (.vcf), or connect directly on WhatsApp, Call, or Email.`
            : `Here is ${fullName}'s Digital Business Card. Flip the 3D card, save contact (.vcf), or connect directly.`,
        },
        footer: {
          text: "Business Smart Card",
        },
        action: {
          name: "cta_url",
          parameters: {
            display_text: "Open Interactive Card",
            url: cardUrl,
          },
        },
      },
    },
  };
}

/**
 * Builds an officially supported Meta Cloud API `template` message payload for
 * business-initiated delivery outside the 24-hour customer service window using
 * an approved Meta template with an image header and dynamic `/v/<slug>` URL button.
 */
export function buildWhatsAppCloudTemplatePayload(
  card: CardPublicView,
  recipientPhone: string,
  templateName: string,
  languageCode = "en",
  originOverride?: string,
): WhatsAppCloudTemplatePayload {
  const cleanTemplate = templateName.trim();
  if (!cleanTemplate) {
    throw new Error("Approved Meta WhatsApp template name is required.");
  }

  const to = normalizeMetaRecipientPhone(recipientPhone);
  const fullName = truncateOgText(card.profile.fullName, 60) || "Digital Business Card";
  const designation = truncateOgText(card.profile.designation, 50) || "Professional";
  const company = truncateOgText(card.business.companyName, 50) || "Independent";
  const frontImageUrl = buildCardOgImageUrl(card, originOverride, "front");

  return {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "template",
    template: {
      name: cleanTemplate,
      language: { code: languageCode.trim() || "en" },
      components: [
        {
          type: "header",
          parameters: [
            {
              type: "image",
              image: { link: frontImageUrl },
            },
          ],
        },
        {
          type: "body",
          parameters: [
            { type: "text", text: fullName },
            { type: "text", text: designation },
            { type: "text", text: company },
          ],
        },
        {
          type: "button",
          sub_type: "url",
          index: "0",
          parameters: [{ type: "text", text: card.slug }],
        },
      ],
    },
  };
}
