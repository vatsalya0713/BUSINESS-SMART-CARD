# Business Smart Card — Zod Validation Architecture

All input schemas live under `src/lib/validations/` and are re-exported from `@/lib/validations` (`src/lib/validation.ts` preserves backward-compatible exports of shared primitives).

## 1. Schema Inventory

| File | Coverage |
| :--- | :--- |
| `common.schema.ts` | `idSchema`, `slugSchema`, `emailSchema`, `optionalEmailSchema`, `passwordSchema`, `requiredPhoneSchema`, `optionalPhoneSchema`, `safeUrlSchema`, `optionalUrlSchema`, `hexColorSchema`, `isApprovedImageUrl`, `approvedImageUrlSchema`, `paginationQuerySchema`, `passwordStrength` |
| `theme.schema.ts` | `cardThemeOverridesSchema` (strict hex colors, allowlisted `TemplateFontKey`, radii, shadows, button styles, spacing, borders, and `optionalApprovedImageUrlSchema`) |
| `card.schema.ts` | `cardCreateSchema`, `cardDraftPatchSchema`, `cardListQuerySchema`, `cardProfileSchema`, `cardBusinessSchema`, `cardContactSchema`, `cardSectionConfigSchema`, `socialLinkSchema` |
| `template.schema.ts` | `templateCategorySchema`, `templateQuerySchema`, `adminCreateTemplateSchema` (`baseRendererKey` + semver validation) |
| `auth.schema.ts` | `loginSchema`, `signupSchema`, `forgotPasswordSchema`, `resetPasswordSchema`, `verifyEmailSchema` |
| `organization.schema.ts` | `createOrganizationSchema`, `updateOrganizationSchema`, `switchOrganizationSchema` |
| `team.schema.ts` | `inviteMemberSchema`, `updateMemberSchema`, `offboardMemberSchema` (requires `reassignToMemberId` when disposition is `reassign`), `departmentInputSchema`, `bulkImportMembersSchema`, `teamQuerySchema` |
| `lead.schema.ts` | `enquiryInputSchema`, `publicContactSubmitSchema`, `leadNoteInputSchema`, `leadQuerySchema` |
| `contact.schema.ts` | `createContactSchema`, `updateContactSchema`, `contactQuerySchema` |
| `account.schema.ts` | `updateAccountProfileSchema`, `updateAccountPreferencesSchema`, `updateAccountPrivacySchema`, `deleteAccountRequestSchema` |
| `domain.schema.ts` | `addDomainSchema`, `linkDomainCardSchema` |
| `integration.schema.ts` | `toggleIntegrationSchema`, `configureIntegrationSchema` |
| `media.schema.ts` | `ALLOWED_IMAGE_MIMES` (`image/png`, `image/jpeg`, `image/webp`), `MAX_IMAGE_UPLOAD_BYTES` (5 MB), `createSignedUploadSchema`, `confirmUploadSchema` |
| `support.schema.ts` | `submitPublicContactSchema`, `createSupportTicketSchema`, `replySupportTicketSchema`, `ticketQuerySchema` |
| `qr.schema.ts` | `createQrRecordSchema`, `updateQrRecordSchema` |
| `billing.schema.ts` | `createCheckoutSessionSchema`, `createNfcOrderSchema` |
| `admin.schema.ts` | `adminUpdatePlatformSettingsSchema`, `adminCreateCategorySchema`, `adminCreateCouponSchema` |

## 2. Security & Boundary Rules Enforced in Schemas

1. **Strict mutation shapes:** Auth, team, domain, media, integration, account, QR, billing, and support schemas use `.strict()` to reject unexpected/privileged keys.
2. **Protocol safety:** `safeUrlSchema` and `isApprovedImageUrl` block `javascript:`, `data:`, `vbscript:`, and protocol-relative `//` payloads.
3. **Upload MIME allowlisting:** `image/svg+xml` is explicitly rejected in both `createSignedUploadSchema` and `FileUploader`.
4. **Defense-in-depth token sanitization:** Even when corrupted/untrusted `CardThemeOverrides` bypass client forms, `resolveTokens()` in `src/features/templates/tokens.ts` re-validates every color, font, enum, and `backgroundImageUrl` before returning CSS styles.
