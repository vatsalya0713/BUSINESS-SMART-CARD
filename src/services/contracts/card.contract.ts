import type { PaginatedResult, ServiceResult } from "@/services/errors";
import type {
  BusinessCard,
  CardDraft,
  CardPublicView,
  CardScope,
  CardStatus,
  CardVisibility,
  PublishedCardSnapshot,
  SlugResolution,
} from "@/types";

export interface CardListQuery {
  ownerId?: string;
  organizationId?: string;
  scope?: CardScope;
  status?: CardStatus | "all";
  visibility?: CardVisibility;
  search?: string;
  limit?: number;
  cursor?: string;
}

export type CardCreateInput = Omit<BusinessCard, "id" | "createdAt" | "updatedAt" | "stats">;

export type CardDraftPatch = Partial<
  Omit<BusinessCard, "id" | "createdAt" | "updatedAt" | "stats" | "ownerId" | "organizationId" | "profile" | "business" | "contact">
> & {
  profile?: Partial<BusinessCard["profile"]>;
  business?: Partial<BusinessCard["business"]>;
  contact?: Partial<BusinessCard["contact"]>;
};

export interface CardUpdateOptions {
  expectedRevision?: number;
}

export interface CardService {
  list(query?: CardListQuery): Promise<BusinessCard[]>;
  listPaginated(query?: CardListQuery): Promise<PaginatedResult<BusinessCard>>;
  getById(id: string): Promise<BusinessCard | null>;
  getDraft(cardId: string): Promise<CardDraft | null>;
  create(input: CardCreateInput): Promise<ServiceResult<BusinessCard>>;
  update(id: string, patch: Partial<BusinessCard>, options?: CardUpdateOptions): Promise<ServiceResult<BusinessCard>>;
  saveDraft(id: string, patch: CardDraftPatch, expectedRevision?: number): Promise<ServiceResult<CardDraft>>;
  publish(id: string, expectedRevision?: number): Promise<ServiceResult<PublishedCardSnapshot>>;
  unpublish(id: string): Promise<ServiceResult<BusinessCard>>;
  archive(id: string): Promise<ServiceResult<BusinessCard>>;
  delete(id: string): Promise<ServiceResult<null>>;
  /** Backward-compatible helpers kept for existing UI consumers. */
  remove(id: string): Promise<ServiceResult<null>>;
  duplicate(id: string): Promise<ServiceResult<BusinessCard>>;
  setStatus(id: string, status: CardStatus): Promise<ServiceResult<BusinessCard>>;
  isSlugAvailable(slug: string, excludeCardId?: string): Promise<boolean>;
  resolveSlug(slug: string): Promise<SlugResolution>;
  /** Strictly returns sanitized public DTO for published, non-private cards. */
  getPublishedBySlug(slug: string): Promise<CardPublicView | null>;
  /** Returns immutable published snapshot for owner preview inside dashboard/editors. */
  getPublishedCardForOwnerPreview(cardId: string): Promise<PublishedCardSnapshot | null>;
  listPublishedSlugs(): Promise<string[]>;
  /** Safe public sample cards used by template marketplace & hero previews. */
  listSamplePreviewCards(): Promise<CardPublicView[]>;
}
