"use client";

import { LuCircleAlert as AlertCircle, LuArrowDown as ArrowDown, LuArrowLeft as ArrowLeft, LuArrowUp as ArrowUp, LuBox as Box, LuCheck as Check, LuClock as Clock, LuExternalLink as ExternalLink, LuEye as Eye, LuEyeOff as EyeOff, LuLoaderCircle as Loader2, LuPlus as Plus, LuRefreshCw as RefreshCw, LuSave as Save, LuSlidersVertical as Sliders, LuSmartphone as Smartphone, LuTrash2 as Trash2 } from "react-icons/lu";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { uploadCardAssetAction } from "@/app/actions/media.actions";
import { ColorPicker } from "@/components/shared/color-picker";
import { FileUploader } from "@/components/shared/file-uploader";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ALL_SECTION_TYPES, DEFAULT_STOCK_MEDIA, weekdayHours } from "@/config/card-defaults";
import { PHYSICAL_FINISH_OPTIONS, PHYSICAL_MATERIAL_OPTIONS } from "@/features/card-3d/materials";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { DEFAULT_TEMPLATE_TOKENS } from "@/features/templates/tokens";
import { slugify } from "@/lib/format";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { services } from "@/services";
import type {
  BusinessCard,
  CardSectionType,
  CardVisibility,
  PhysicalCardFinish,
  PhysicalCardMaterialPreset,
  SocialPlatform,
  TemplateDefinition,
} from "@/types";

import { useDraftAutosave } from "./use-draft-autosave";

const LazyPhysicalCard3D = dynamic(
  () => import("@/features/card-3d/physical-business-card-3d").then((m) => m.PhysicalBusinessCard3D),
  {
    ssr: false,
    loading: () => (
      <div className="aspect-[1.75/1] w-full animate-pulse rounded-[18px] border bg-muted/60" />
    ),
  },
);

const DAY_LABELS: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

function buildEditablePayload(c: BusinessCard) {
  return {
    name: c.name,
    slug: c.slug,
    templateId: c.templateId,
    templateVersion: c.templateVersion,
    visibility: c.visibility,
    profile: c.profile,
    business: c.business,
    contact: c.contact,
    socials: c.socials,
    sections: c.sections,
    services: c.services,
    products: c.products,
    gallery: c.gallery,
    portfolio: c.portfolio,
    testimonials: c.testimonials,
    hours: c.hours,
    theme: c.theme,
  };
}

export function SimpleCardEditor({
  initialCard,
  initialTemplates,
}: {
  initialCard: BusinessCard;
  initialTemplates?: TemplateDefinition[];
}) {
  const isSupabaseMode = isSupabaseProviderEnabled();
  const [card, setCard] = useState<BusinessCard>(() => ({
    ...initialCard,
    hours: initialCard.hours.length > 0 ? initialCard.hours : weekdayHours(),
  }));
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const [publishing, setPublishing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"profile" | "3d">("profile");
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [slugCheck, setSlugCheck] = useState<{
    slug: string;
    state: "checking" | "available" | "taken";
  } | null>(null);

  useEffect(() => {
    if (initialTemplates && initialTemplates.length > 0) return;
    let active = true;
    services.templates.list().then((items) => {
      if (active) setTemplates(items);
    });
    return () => {
      active = false;
    };
  }, [initialTemplates]);

  const normalizedSlug = slugify(card.slug);
  const slugStatus: "idle" | "checking" | "available" | "taken" =
    normalizedSlug.length >= 3 &&
    normalizedSlug !== initialCard.slug.toLowerCase() &&
    slugCheck?.slug === normalizedSlug
      ? slugCheck.state
      : "idle";

  // Live slug check whenever slug changes from initial value
  useEffect(() => {
    if (normalizedSlug.length < 3 || normalizedSlug === initialCard.slug.toLowerCase()) {
      return;
    }
    let active = true;
    const t = setTimeout(() => {
      if (active) setSlugCheck({ slug: normalizedSlug, state: "checking" });
      services.cards
        .isSlugAvailable(normalizedSlug, card.id)
        .then((ok) => {
          if (active) setSlugCheck({ slug: normalizedSlug, state: ok ? "available" : "taken" });
        })
        .catch(() => {
          if (active) setSlugCheck(null);
        });
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [card.id, normalizedSlug, initialCard.slug]);

  const editablePayload = useMemo(() => buildEditablePayload(card), [card]);
  const initialSavedKey = useMemo(
    () =>
      JSON.stringify(
        buildEditablePayload({
          ...initialCard,
          hours: initialCard.hours.length > 0 ? initialCard.hours : weekdayHours(),
        }),
      ),
    [initialCard],
  );

  const persistDraft = useCallback(
    async (latestPayload: ReturnType<typeof buildEditablePayload>) => {
      const res = await services.cards.saveDraft(card.id, latestPayload, card.revision);
      if (res.ok && res.data) {
        setCard((prev) => ({
          ...prev,
          revision: res.data!.revision,
          updatedAt: res.data!.updatedAt,
        }));
        return { ok: true };
      }
      return {
        ok: false,
        error: res.error ?? "Failed to save draft changes.",
        errorCode: res.errorCode,
      };
    },
    [card.id, card.revision],
  );

  const autosave = useDraftAutosave({
    value: editablePayload,
    savedKey: initialSavedKey,
    enabled: true,
    debounceMs: 1500,
    onSave: persistDraft,
  });

  const tpl = templates.find((t) => t.id === card.templateId) ?? templates[0];
  const primaryColor = card.theme.primaryColor ?? tpl?.tokens.primaryColor ?? DEFAULT_TEMPLATE_TOKENS.primaryColor;

  async function handleSave() {
    const res = await autosave.saveNow();
    if (res.ok) {
      toast.success(isSupabaseMode ? "Draft saved" : "Card draft saved (demo)", {
        description: isSupabaseMode
          ? "Draft saved privately. Publish when ready to update your public card."
          : "Draft edits remain isolated until published.",
      });
    } else {
      toast.error(res.error ?? "Failed to save changes");
    }
  }

  async function handlePublish() {
    setPublishing(true);
    if (autosave.isDirty) {
      const saved = await autosave.saveNow();
      if (!saved.ok) {
        setPublishing(false);
        toast.error(saved.error ?? "Fix unsaved draft errors before publishing.");
        return;
      }
    }
    const pubRes = await services.cards.publish(card.id);
    if (pubRes.ok) {
      const refreshed = await services.cards.getById(card.id);
      if (refreshed) {
        setCard(refreshed);
        autosave.markSynced(JSON.stringify(buildEditablePayload(refreshed)));
      } else {
        setCard((prev) => ({ ...prev, status: "published" }));
      }
      toast.success(card.status === "published" ? "Card republished live" : "Card published live", {
        description: `Live at /v/${card.slug}`,
      });
    } else {
      toast.error(pubRes.error ?? "Complete required profile & contact details before publishing.");
    }
    setPublishing(false);
  }

  async function handleUnpublish() {
    setPublishing(true);
    const res = await services.cards.unpublish(card.id);
    if (res.ok && res.data) {
      setCard(res.data);
      autosave.markSynced(JSON.stringify(buildEditablePayload(res.data)));
      toast.success("Card unpublished. Public URL now returns Not Found.");
    } else {
      toast.error(res.error ?? "Unable to unpublish card.");
    }
    setPublishing(false);
  }

  async function handleReloadLatest() {
    const latest = await services.cards.getById(card.id);
    if (latest) {
      const normalized = {
        ...latest,
        hours: latest.hours.length > 0 ? latest.hours : weekdayHours(),
      };
      setCard(normalized);
      autosave.markSynced(JSON.stringify(buildEditablePayload(normalized)));
      toast.success("Loaded latest saved version.");
    } else {
      toast.error("Unable to reload card.");
    }
  }

  function makeUploader(purpose: "avatar" | "logo" | "cover" | "gallery") {
    if (!isSupabaseMode) return undefined;
    return async (file: File) => {
      const fd = new FormData();
      fd.set("file", file);
      fd.set("purpose", purpose);
      if (card.ownershipType === "organization" && card.organizationId) {
        fd.set("organizationId", card.organizationId);
      }
      const res = await uploadCardAssetAction(fd);
      return res.ok && res.data ? { url: res.data.signedUrl } : { error: res.error };
    };
  }

  function moveSection(index: number, delta: -1 | 1) {
    const next = [...card.sections];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setCard((c) => ({ ...c, sections: next }));
  }

  function addSection(type: CardSectionType) {
    if (card.sections.some((s) => s.type === type)) {
      setCard((c) => ({
        ...c,
        sections: c.sections.map((s) => (s.type === type ? { ...s, visible: true } : s)),
      }));
      return;
    }
    setCard((c) => ({
      ...c,
      sections: [...c.sections, { id: `sec_${type}_${Date.now()}`, type, visible: true }],
    }));
  }

  function removeSection(id: string) {
    setCard((c) => ({ ...c, sections: c.sections.filter((s) => s.id !== id) }));
  }

  const missingSections = ALL_SECTION_TYPES.filter((t) => !card.sections.some((s) => s.type === t && s.visible));
  const saving = autosave.status === "saving";

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/cards">
              <ArrowLeft /> Cards
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="type-h4">{card.name}</h1>
              <StatusBadge status={card.status} />
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
              >
                {autosave.status === "saving" && (
                  <>
                    <Loader2 className="size-3 animate-spin" /> Saving…
                  </>
                )}
                {autosave.status === "saved" && (
                  <>
                    <Check className="size-3 text-success" /> Saved
                  </>
                )}
                {autosave.status === "dirty" && (
                  <>
                    <Clock className="size-3 text-warning" /> Unsaved changes
                  </>
                )}
                {autosave.status === "error" && (
                  <>
                    <AlertCircle className="size-3 text-destructive" /> Save failed
                  </>
                )}
                {autosave.status === "conflict" && (
                  <>
                    <AlertCircle className="size-3 text-destructive" /> Version conflict
                  </>
                )}
                {autosave.status === "idle" && <>v{card.revision ?? 1}</>}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">Simple Card Editor · /{card.slug}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setPreviewOpen(true)}>
            <Eye /> Preview Draft
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/cards/${card.id}/advanced-editor`}>
              <Sliders /> Advanced Editor
            </Link>
          </Button>
          <Button variant="outline" size="sm" onClick={handleSave} disabled={saving || publishing}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            {saving ? "Saving…" : "Save Changes"}
          </Button>
          {card.status === "published" && (
            <Button variant="ghost" size="sm" onClick={handleUnpublish} disabled={publishing}>
              Unpublish
            </Button>
          )}
          <Button size="sm" onClick={handlePublish} disabled={saving || publishing}>
            {publishing && <Loader2 className="animate-spin" />}
            {card.status === "published" ? "Republish" : "Publish"}
          </Button>
        </div>
      </div>

      {(autosave.status === "error" || autosave.status === "conflict") && (
        <Alert variant="destructive">
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{autosave.errorMessage ?? "Draft changes could not be saved. Your local edits are preserved."}</span>
            <div className="flex gap-2">
              {autosave.status === "conflict" && (
                <Button type="button" size="sm" variant="outline" onClick={handleReloadLatest}>
                  <RefreshCw /> Reload Latest
                </Button>
              )}
              <Button type="button" size="sm" variant="outline" onClick={handleSave}>
                Retry Save
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Mobile View Switcher */}
      <div className="flex rounded-lg border bg-card p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("edit")}
          className={`flex-1 rounded-md py-2 text-xs font-medium ${mobileView === "edit" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
        >
          Edit Content
        </button>
        <button
          type="button"
          onClick={() => setMobileView("preview")}
          className={`flex-1 rounded-md py-2 text-xs font-medium ${mobileView === "preview" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
        >
          Live Preview
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        {/* Form Column */}
        <div className={mobileView === "preview" ? "hidden lg:block" : "block"}>
          <Tabs defaultValue="identity" className="rounded-xl border bg-card p-4 shadow-xs sm:p-6">
            <TabsList className="mb-5 flex w-full flex-wrap justify-start gap-1">
              <TabsTrigger value="identity">Profile &amp; Brand</TabsTrigger>
              <TabsTrigger value="contact">Contact &amp; Social</TabsTrigger>
              <TabsTrigger value="offerings">Services &amp; Work</TabsTrigger>
              <TabsTrigger value="sections">Sections &amp; Theme</TabsTrigger>
            </TabsList>

            {/* Tab 1: Profile & Brand */}
            <TabsContent value="identity" className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <FileUploader
                  variant="avatar"
                  label="Profile Photo"
                  value={card.profile.photoUrl}
                  onChange={(url) => setCard((c) => ({ ...c, profile: { ...c.profile, photoUrl: url } }))}
                  onUploadFile={makeUploader("avatar")}
                />
                <FileUploader
                  variant="avatar"
                  label="Company Logo"
                  value={card.business.logoUrl}
                  onChange={(url) => setCard((c) => ({ ...c, business: { ...c.business, logoUrl: url } }))}
                  onUploadFile={makeUploader("logo")}
                />
              </div>

              <FileUploader
                variant="dropzone"
                label="Cover Banner Image (optional)"
                value={card.business.coverImageUrl}
                onChange={(url) => setCard((c) => ({ ...c, business: { ...c.business, coverImageUrl: url } }))}
                onUploadFile={makeUploader("cover")}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="se-title">Internal Card Title</Label>
                  <Input
                    id="se-title"
                    value={card.name}
                    onChange={(e) => setCard((c) => ({ ...c, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="se-slug">Public Slug (/v/slug)</Label>
                    {slugStatus === "checking" && <span className="text-[11px] text-muted-foreground">Checking…</span>}
                    {slugStatus === "available" && <span className="text-[11px] font-medium text-success">Available</span>}
                    {slugStatus === "taken" && <span className="text-[11px] font-medium text-destructive">Already taken</span>}
                  </div>
                  <Input
                    id="se-slug"
                    className="font-mono text-xs"
                    value={card.slug}
                    onChange={(e) => setCard((c) => ({ ...c, slug: slugify(e.target.value) }))}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="se-name">Full Name</Label>
                  <Input
                    id="se-name"
                    value={card.profile.fullName}
                    onChange={(e) => setCard((c) => ({ ...c, profile: { ...c.profile, fullName: e.target.value } }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="se-desig">Designation</Label>
                  <Input
                    id="se-desig"
                    value={card.profile.designation}
                    onChange={(e) => setCard((c) => ({ ...c, profile: { ...c.profile, designation: e.target.value } }))}
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="se-company">Company Name</Label>
                  <Input
                    id="se-company"
                    value={card.business.companyName}
                    onChange={(e) => setCard((c) => ({ ...c, business: { ...c.business, companyName: e.target.value } }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="se-vis">Card Visibility</Label>
                  <Select
                    value={card.visibility}
                    onValueChange={(v) => setCard((c) => ({ ...c, visibility: v as CardVisibility }))}
                  >
                    <SelectTrigger id="se-vis">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="public">Public (indexed)</SelectItem>
                      <SelectItem value="unlisted">Unlisted (direct link, noindex)</SelectItem>
                      <SelectItem value="private">Private (hidden)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="se-tagline">Tagline</Label>
                <Input
                  id="se-tagline"
                  value={card.business.tagline ?? ""}
                  onChange={(e) => setCard((c) => ({ ...c, business: { ...c.business, tagline: e.target.value } }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="se-bio">About / Bio</Label>
                <Textarea
                  id="se-bio"
                  rows={3}
                  value={card.profile.bio}
                  onChange={(e) => setCard((c) => ({ ...c, profile: { ...c.profile, bio: e.target.value } }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="se-bdesc">Business Description (optional)</Label>
                <Textarea
                  id="se-bdesc"
                  rows={3}
                  value={card.business.description ?? ""}
                  onChange={(e) => setCard((c) => ({ ...c, business: { ...c.business, description: e.target.value } }))}
                />
              </div>
            </TabsContent>

            {/* Tab 2: Contact & Social */}
            <TabsContent value="contact" className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="se-phone">Phone</Label>
                  <Input
                    id="se-phone"
                    value={card.contact.phone ?? ""}
                    onChange={(e) => setCard((c) => ({ ...c, contact: { ...c.contact, phone: e.target.value } }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="se-wa">WhatsApp</Label>
                  <Input
                    id="se-wa"
                    value={card.contact.whatsapp ?? ""}
                    onChange={(e) => setCard((c) => ({ ...c, contact: { ...c.contact, whatsapp: e.target.value } }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="se-email">Email</Label>
                  <Input
                    id="se-email"
                    type="email"
                    value={card.contact.email ?? ""}
                    onChange={(e) => setCard((c) => ({ ...c, contact: { ...c.contact, email: e.target.value } }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="se-web">Website</Label>
                  <Input
                    id="se-web"
                    value={card.contact.website ?? ""}
                    onChange={(e) => setCard((c) => ({ ...c, contact: { ...c.contact, website: e.target.value } }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="se-addr">Business Address &amp; Map Location</Label>
                <Input
                  id="se-addr"
                  value={card.contact.address ?? ""}
                  onChange={(e) =>
                    setCard((c) => ({ ...c, contact: { ...c.contact, address: e.target.value, mapQuery: e.target.value } }))
                  }
                />
              </div>

              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Social Links</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCard((c) => ({ ...c, socials: [...c.socials, { platform: "linkedin", url: "https://linkedin.com" }] }))
                    }
                  >
                    <Plus /> Add link
                  </Button>
                </div>
                {card.socials.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <Select
                      value={s.platform}
                      onValueChange={(v) =>
                        setCard((c) => ({
                          ...c,
                          socials: c.socials.map((row, i) => (i === idx ? { ...row, platform: v as SocialPlatform } : row)),
                        }))
                      }
                    >
                      <SelectTrigger className="w-36">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["linkedin", "instagram", "twitter", "facebook", "youtube", "github", "dribbble", "behance", "website"].map(
                          (p) => (
                            <SelectItem key={p} value={p} className="capitalize">
                              {p === "twitter" ? "X / Twitter" : p}
                            </SelectItem>
                          ),
                        )}
                      </SelectContent>
                    </Select>
                    <Input
                      value={s.url}
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          socials: c.socials.map((row, i) => (i === idx ? { ...row, url: e.target.value } : row)),
                        }))
                      }
                    />
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Remove social link"
                      onClick={() => setCard((c) => ({ ...c, socials: c.socials.filter((_, i) => i !== idx) }))}
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>
            </TabsContent>

            {/* Tab 3: Services, Products, Portfolio, Gallery, Testimonials & Hours */}
            <TabsContent value="offerings" className="space-y-6">
              {/* Services */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Services ({card.services.length})</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCard((c) => ({
                        ...c,
                        services: [
                          ...c.services,
                          { id: `srv_${Date.now()}`, title: "New Service", description: "Describe what clients receive.", price: "₹5,000" },
                        ],
                      }))
                    }
                  >
                    <Plus /> Add service
                  </Button>
                </div>
                {card.services.map((srv, idx) => (
                  <div key={srv.id} className="space-y-2 rounded-xl border bg-subtle p-3.5">
                    <div className="flex gap-2">
                      <Input
                        value={srv.title}
                        placeholder="Service title"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            services: c.services.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row)),
                          }))
                        }
                      />
                      <Input
                        value={srv.price ?? ""}
                        placeholder="Price"
                        className="w-32"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            services: c.services.map((row, i) => (i === idx ? { ...row, price: e.target.value } : row)),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        aria-label="Delete service"
                        onClick={() => setCard((c) => ({ ...c, services: c.services.filter((_, i) => i !== idx) }))}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    <Input
                      value={srv.description}
                      placeholder="Short description"
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          services: c.services.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Products */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Products ({card.products.length})</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCard((c) => ({
                        ...c,
                        products: [
                          ...c.products,
                          { id: `prd_${Date.now()}`, name: "Featured Product", description: "Highlight a product or package.", price: "₹1,499", imageUrl: DEFAULT_STOCK_MEDIA.product },
                        ],
                      }))
                    }
                  >
                    <Plus /> Add product
                  </Button>
                </div>
                {card.products.map((p, idx) => (
                  <div key={p.id} className="space-y-2 rounded-xl border bg-subtle p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={p.name}
                        placeholder="Product name"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            products: c.products.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                          }))
                        }
                      />
                      <Input
                        value={p.price ?? ""}
                        placeholder="Price"
                        className="w-28"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            products: c.products.map((row, i) => (i === idx ? { ...row, price: e.target.value } : row)),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete product"
                        onClick={() => setCard((c) => ({ ...c, products: c.products.filter((_, i) => i !== idx) }))}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    <Input
                      value={p.description}
                      placeholder="Product description"
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          products: c.products.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Portfolio & Gallery */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Portfolio ({card.portfolio.length})</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCard((c) => ({
                        ...c,
                        portfolio: [
                          ...c.portfolio,
                          { id: `pf_${Date.now()}`, title: "New Case Study", description: "Measured impact and project outcomes." },
                        ],
                      }))
                    }
                  >
                    <Plus /> Add project
                  </Button>
                </div>
                {card.portfolio.map((pf, idx) => (
                  <div key={pf.id} className="space-y-2 rounded-xl border bg-subtle p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={pf.title}
                        placeholder="Project title"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            portfolio: c.portfolio.map((row, i) => (i === idx ? { ...row, title: e.target.value } : row)),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete portfolio item"
                        onClick={() => setCard((c) => ({ ...c, portfolio: c.portfolio.filter((_, i) => i !== idx) }))}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    <Input
                      value={pf.description}
                      placeholder="Project description"
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          portfolio: c.portfolio.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row)),
                        }))
                      }
                    />
                    <Input
                      value={pf.url ?? ""}
                      placeholder="Case study URL (optional)"
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          portfolio: c.portfolio.map((row, i) => (i === idx ? { ...row, url: e.target.value || undefined } : row)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Gallery */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Gallery ({card.gallery.length})</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCard((c) => ({
                        ...c,
                        gallery: [...c.gallery, { id: `gal_${Date.now()}`, imageUrl: DEFAULT_STOCK_MEDIA.gallery, alt: "Workspace" }],
                      }))
                    }
                  >
                    <Plus /> Add photo
                  </Button>
                </div>
                {card.gallery.map((g, idx) => (
                  <div key={g.id} className="space-y-2 rounded-xl border bg-subtle p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={g.alt}
                        placeholder="Image description (alt text)"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            gallery: c.gallery.map((row, i) => (i === idx ? { ...row, alt: e.target.value } : row)),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete gallery item"
                        onClick={() => setCard((c) => ({ ...c, gallery: c.gallery.filter((_, i) => i !== idx) }))}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    <Input
                      value={g.imageUrl}
                      placeholder="HTTPS Image URL"
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          gallery: c.gallery.map((row, i) => (i === idx ? { ...row, imageUrl: e.target.value } : row)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Testimonials */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Testimonials ({card.testimonials.length})</h2>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCard((c) => ({
                        ...c,
                        testimonials: [
                          ...c.testimonials,
                          { id: `tst_${Date.now()}`, author: "Client Name", role: "Founder", quote: "Outstanding professionalism and clear results.", rating: 5 },
                        ],
                      }))
                    }
                  >
                    <Plus /> Add testimonial
                  </Button>
                </div>
                {card.testimonials.map((tst, idx) => (
                  <div key={tst.id} className="space-y-2 rounded-xl border bg-subtle p-3">
                    <div className="flex items-center gap-2">
                      <Input
                        value={tst.author}
                        placeholder="Client name"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            testimonials: c.testimonials.map((row, i) => (i === idx ? { ...row, author: e.target.value } : row)),
                          }))
                        }
                      />
                      <Input
                        value={tst.role ?? ""}
                        placeholder="Role / Company"
                        onChange={(e) =>
                          setCard((c) => ({
                            ...c,
                            testimonials: c.testimonials.map((row, i) => (i === idx ? { ...row, role: e.target.value } : row)),
                          }))
                        }
                      />
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Delete testimonial"
                        onClick={() => setCard((c) => ({ ...c, testimonials: c.testimonials.filter((_, i) => i !== idx) }))}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      value={tst.quote}
                      placeholder="Testimonial quote"
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          testimonials: c.testimonials.map((row, i) => (i === idx ? { ...row, quote: e.target.value } : row)),
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Business Hours */}
              <div className="space-y-3 border-t pt-4">
                <h2 className="type-h4">Working Hours</h2>
                <div className="space-y-2">
                  {card.hours.map((entry, idx) => (
                    <div key={entry.day} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-subtle px-3 py-2 text-xs">
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={!entry.closed}
                          aria-label={`Open on ${DAY_LABELS[entry.day] ?? entry.day}`}
                          onCheckedChange={(openNow) =>
                            setCard((c) => ({
                              ...c,
                              hours: c.hours.map((h, i) => (i === idx ? { ...h, closed: !openNow } : h)),
                            }))
                          }
                        />
                        <span className="w-20 font-medium">{DAY_LABELS[entry.day] ?? entry.day}</span>
                      </div>
                      {entry.closed ? (
                        <span className="text-muted-foreground">Closed</span>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="time"
                            value={entry.open}
                            className="h-7 w-28 text-xs"
                            onChange={(e) =>
                              setCard((c) => ({
                                ...c,
                                hours: c.hours.map((h, i) => (i === idx ? { ...h, open: e.target.value } : h)),
                              }))
                            }
                          />
                          <span>to</span>
                          <Input
                            type="time"
                            value={entry.close}
                            className="h-7 w-28 text-xs"
                            onChange={(e) =>
                              setCard((c) => ({
                                ...c,
                                hours: c.hours.map((h, i) => (i === idx ? { ...h, close: e.target.value } : h)),
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Tab 4: Sections & Basic Theme */}
            <TabsContent value="sections" className="space-y-6">
              <div className="space-y-3">
                <h2 className="type-h4">Basic Theme</h2>
                <div className="grid gap-4 rounded-xl border bg-subtle p-4 sm:grid-cols-2">
                  <ColorPicker
                    label="Primary Colour"
                    value={primaryColor}
                    onChange={(hex) => setCard((c) => ({ ...c, theme: { ...c.theme, primaryColor: hex } }))}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <Label className="type-label">Template</Label>
                    <Select value={card.templateId} onValueChange={(v) => setCard((c) => ({ ...c, templateId: v }))}>
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label className="type-label">3D Card Finish</Label>
                    <Select
                      value={card.theme.cardFinish ?? "auto"}
                      onValueChange={(v) =>
                        setCard((c) => ({
                          ...c,
                          theme: {
                            ...c.theme,
                            cardFinish: v === "auto" ? undefined : (v as PhysicalCardFinish),
                          },
                        }))
                      }
                    >
                      <SelectTrigger className="w-40" aria-label="3D card finish">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Template Default</SelectItem>
                        {PHYSICAL_FINISH_OPTIONS.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label className="type-label">3D Material</Label>
                    <Select
                      value={card.theme.cardMaterialPreset ?? "auto"}
                      onValueChange={(v) =>
                        setCard((c) => ({
                          ...c,
                          theme: {
                            ...c.theme,
                            cardMaterialPreset:
                              v === "auto" ? undefined : (v as PhysicalCardMaterialPreset),
                          },
                        }))
                      }
                    >
                      <SelectTrigger className="w-40" aria-label="3D card material">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">Template Default</SelectItem>
                        {PHYSICAL_MATERIAL_OPTIONS.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="type-h4">Reorder &amp; Toggle Sections</h2>
                  {missingSections.length > 0 && (
                    <Select onValueChange={(v) => addSection(v as CardSectionType)}>
                      <SelectTrigger className="w-44">
                        <SelectValue placeholder="+ Add section…" />
                      </SelectTrigger>
                      <SelectContent>
                        {missingSections.map((t) => (
                          <SelectItem key={t} value={t} className="capitalize">
                            {t}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-2">
                  {card.sections.map((sec, idx) => (
                    <div key={sec.id} className="flex items-center justify-between gap-2 rounded-xl border bg-subtle px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <Switch
                          checked={sec.visible}
                          aria-label={`Toggle ${sec.type} visibility`}
                          onCheckedChange={(v) =>
                            setCard((c) => ({
                              ...c,
                              sections: c.sections.map((s) => (s.id === sec.id ? { ...s, visible: v } : s)),
                            }))
                          }
                        />
                        <span className="text-sm font-medium capitalize">{sec.type}</span>
                        {!sec.visible && <EyeOff className="size-3.5 text-muted-foreground" />}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={idx === 0}
                          aria-label={`Move ${sec.type} up`}
                          onClick={() => moveSection(idx, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          disabled={idx === card.sections.length - 1}
                          aria-label={`Move ${sec.type} down`}
                          onClick={() => moveSection(idx, 1)}
                        >
                          <ArrowDown />
                        </Button>
                        <Button
                          type="button"
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Remove ${sec.type}`}
                          onClick={() => removeSection(sec.id)}
                        >
                          <Trash2 className="text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Sticky Live Preview */}
        <aside className={mobileView === "edit" ? "hidden lg:block" : "block"}>
          <div className="sticky top-20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
              <div className="inline-flex rounded-lg border bg-card p-0.5" role="group" aria-label="Preview mode">
                <button
                  type="button"
                  onClick={() => setPreviewMode("profile")}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    previewMode === "profile" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Smartphone className="size-3" /> Profile
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("3d")}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${
                    previewMode === "3d" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  <Box className="size-3" /> 3D Card
                </button>
              </div>
              {card.status === "published" && card.visibility !== "private" ? (
                <Link href={`/v/${card.slug}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                  <ExternalLink className="size-3.5" /> View Live Card
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <Eye className="size-3.5" /> Expand Preview
                </button>
              )}
            </div>
            {previewMode === "3d" ? (
              <div className="rounded-2xl border bg-card/85 p-3 shadow-md">
                <LazyPhysicalCard3D card={card} template={tpl} interactive={false} compact showControls />
              </div>
            ) : (
              <div className="mx-auto max-w-[380px] overflow-hidden rounded-[2rem] border-4 border-foreground/85 bg-background shadow-lg">
                <div className="max-h-[640px] overflow-y-auto scrollbar-none">
                  <BusinessCardRenderer card={card} template={tpl} interactive={false} compact />
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Responsive Draft Preview Modal */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between gap-2 pr-6">
              <span>Draft Card Preview ({card.visibility})</span>
              <div className="inline-flex rounded-lg border bg-card p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewMode("profile")}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    previewMode === "profile" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  Full Profile
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("3d")}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    previewMode === "3d" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  3D Card
                </button>
              </div>
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[70vh] overflow-y-auto rounded-xl border bg-subtle p-4">
            {previewMode === "3d" ? (
              <LazyPhysicalCard3D card={card} template={tpl} interactive={false} showControls />
            ) : (
              <div className="mx-auto max-w-[390px] overflow-hidden rounded-2xl border shadow-md">
                <BusinessCardRenderer card={card} template={tpl} interactive />
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
