import type { ServiceResult } from "@/services/errors";
import type {
  AIDesignPreferencesInput,
  AIGeneratedDesignPayload,
  AIGenerationStatus,
  BusinessCard,
  CardDesignDocument,
  CustomCardTemplate,
  CustomTemplateOwnerType,
  CustomTemplateStatus,
  CustomTemplateVisibility,
  StudioCategory,
} from "@/types";

export interface CustomTemplateListQuery {
  ownerType?: CustomTemplateOwnerType | "all";
  organizationId?: string;
  category?: StudioCategory | "all";
  status?: CustomTemplateStatus | "all";
  search?: string;
}

export interface SaveCustomTemplateInput {
  name: string;
  description: string;
  category: StudioCategory;
  ownerType: CustomTemplateOwnerType;
  organizationId?: string;
  visibility: CustomTemplateVisibility;
  includeSampleContent?: boolean;
  sourcePrompt?: string;
  designConfig: CardDesignDocument;
}

export interface UpdateCustomTemplateInput {
  name?: string;
  description?: string;
  category?: StudioCategory;
  designConfig?: CardDesignDocument;
  status?: CustomTemplateStatus;
}

export interface ApplyCustomTemplateInput {
  customTemplateId: string;
  cardName: string;
  slug: string;
  ownershipType?: "individual" | "organization";
  organizationId?: string;
  fullName: string;
  designation?: string;
  companyName?: string;
  phone?: string;
  email?: string;
  website?: string;
  address?: string;
}

export interface CustomStudioService {
  getAIStatus(): Promise<AIGenerationStatus>;
  generateDesign(input: {
    prompt: string;
    preferences?: AIDesignPreferencesInput;
  }): Promise<ServiceResult<AIGeneratedDesignPayload>>;
  createVariation(input: {
    baseDesign: CardDesignDocument;
    instruction?: string;
  }): Promise<ServiceResult<AIGeneratedDesignPayload>>;
  validateDesign(design: unknown): Promise<ServiceResult<CardDesignDocument>>;
  listMyTemplates(query?: CustomTemplateListQuery): Promise<CustomCardTemplate[]>;
  getCustomTemplate(id: string): Promise<CustomCardTemplate | null>;
  saveCustomTemplate(input: SaveCustomTemplateInput): Promise<ServiceResult<CustomCardTemplate>>;
  updateCustomTemplate(
    id: string,
    patch: UpdateCustomTemplateInput,
  ): Promise<ServiceResult<CustomCardTemplate>>;
  duplicateCustomTemplate(id: string): Promise<ServiceResult<CustomCardTemplate>>;
  archiveCustomTemplate(id: string): Promise<ServiceResult<CustomCardTemplate>>;
  deleteCustomTemplate(id: string): Promise<ServiceResult<null>>;
  applyTemplateToNewCard(input: ApplyCustomTemplateInput): Promise<ServiceResult<BusinessCard>>;
}
