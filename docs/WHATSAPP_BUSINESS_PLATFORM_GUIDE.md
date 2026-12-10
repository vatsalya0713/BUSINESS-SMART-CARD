# WhatsApp Sharing & Official WhatsApp Business Platform Guide

This document explains the supported capabilities, strict platform boundaries, and setup requirements for sharing Business Smart Cards over WhatsApp.

## A. Normal WhatsApp Chat Sharing (`wa.me/?text=...`)

When a card owner clicks **WhatsApp** in the Share dialog, WhatsApp opens with a prefilled invitation message and the canonical public URL (`https://<domain>/v/<slug>`):

```text
Here is <Owner Name>'s Digital Business Card.

View the card, see both sides, save contact and connect:

https://<domain>/v/<slug>
```

WhatsApp's crawler then requests `/v/<slug>` and reads the server-rendered Open Graph tags:
- `og:title`: `<Owner Name> | Digital Business Card`
- `og:description`: `<Designation> at <Company>. View <Owner Name>'s business profile, save contact and connect instantly.`
- `og:image`: `1200×630` PNG card front preview at `/api/og/card/<slug>?v=<snapshot-hash>`

Inside the Share dialog, users can also download:
- **Front Card PNG**: `/api/og/card/<slug>`
- **Back Card PNG**: `/api/og/card/<slug>/back` (or `/api/og/card/<slug>?side=back`)

> Note: Standard `https://wa.me/?text=...` links cannot automatically attach binary images. Downloading Front/Back PNGs lets users manually attach both sides if desired.

## B. Official Meta WhatsApp Business Platform (Cloud API)

Automated delivery of both Front & Back card images plus a single-tap CTA button requires the official **Meta WhatsApp Business Platform Cloud API**, whose server-safe payload builders live in [`src/lib/whatsapp/cloud-api.ts`](../src/lib/whatsapp/cloud-api.ts):

- `buildWhatsAppCloudCardPayloads(card, recipientPhone, origin)` produces:
  1. `type: "image"` — Front card `1200×630` PNG (`/api/og/card/<slug>?v=...`)
  2. `type: "image"` — Back card `1200×630` PNG (`/api/og/card/<slug>/back?v=...`)
  3. `type: "interactive"` (`interactive.type: "cta_url"`) — Official **"Open Interactive Card"** URL button linking to `/v/<slug>` (supported inside an active 24-hour customer service window).
- `buildWhatsAppCloudTemplatePayload(card, recipientPhone, templateName, languageCode, origin)` produces an official `type: "template"` payload with an image header and dynamic `/v/<slug>` URL button for business-initiated messages outside the 24-hour window.

### Official Meta Prerequisites (Not Pre-Configured)
Before sending messages via Meta Cloud API:
1. Complete **Meta Business Verification** in Meta Business Suite.
2. Create a **WhatsApp Business Account (WABA)** and register a verified business phone number.
3. Generate a permanent server-only system user token (`WHATSAPP_CLOUD_ACCESS_TOKEN`) and capture `WHATSAPP_CLOUD_PHONE_NUMBER_ID` in server environment variables (never `NEXT_PUBLIC_`).
4. Submit and obtain Meta approval for any business-initiated message templates (with an Image header + dynamic `/v/{{1}}` URL button).
5. Configure the Meta webhook endpoint to receive inbound customer replies and delivery status receipts.

## C. Interactive Card Experience After Opening `/v/<slug>`

Clicking the WhatsApp preview or CTA opens `/v/<slug>`, where recipients get:
- Realistic 3D interactive business card using the published template (`PhysicalBusinessCard3D`) with Front/Back controls, smooth 180° flip, drag/touch rotation, and reset.
- Validated one-tap **WhatsApp** (`https://wa.me/<digits>?text=Hello...`), **Call** (`tel:`), **Email** (`mailto:`), **Save Contact** (RFC 6350 `.vcf`), **Website**, **Directions**, and **Social Links**, rendered strictly from published `CardPublicView` data.

## D. Strict WhatsApp Platform Limitations

- WhatsApp Open Graph link previews are **static images** rendered by WhatsApp's client.
- Custom JavaScript, interactive HTML buttons, CSS animations, or 3D flip gestures **cannot run inside a WhatsApp link preview**.
- Interactive 3D flipping happens immediately after opening the public card URL `/v/<slug>`.
