"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Sliders,
  Smartphone,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ColorPicker } from "@/components/shared/color-picker";
import { FileUploader } from "@/components/shared/file-uploader";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ALL_SECTION_TYPES, DEFAULT_STOCK_MEDIA } from "@/config/card-defaults";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { DEFAULT_TEMPLATE_TOKENS } from "@/features/templates/tokens";
import { services } from "@/services";
import type { BusinessCard, CardSectionType, SocialPlatform, TemplateDefinition } from "@/types";

export function SimpleCardEditor({
  initialCard,
  initialTemplates,
}: {
  initialCard: BusinessCard;
  initialTemplates?: TemplateDefinition[];
}) {
  const [card, setCard] = useState<BusinessCard>(initialCard);
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const [saving, setSaving] = useState(false);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");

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

  const tpl = templates.find((t) => t.id === card.templateId) ?? templates[0];
  const primaryColor = card.theme.primaryColor ?? tpl?.tokens.primaryColor ?? DEFAULT_TEMPLATE_TOKENS.primaryColor;

  async function handleSave() {
    setSaving(true);
    const res = await services.cards.saveDraft(
      card.id,
      {
        name: card.name,
        slug: card.slug,
        templateId: card.templateId,
        templateVersion: card.templateVersion,
        visibility: card.visibility,
        profile: card.profile,
        business: card.business,
        contact: card.contact,
        socials: card.socials,
        sections: card.sections,
        services: card.services,
        products: card.products,
        gallery: card.gallery,
        portfolio: card.portfolio,
        testimonials: card.testimonials,
        hours: card.hours,
        theme: card.theme,
      },
      card.revision,
    );
    setSaving(false);
    if (res.ok && res.data) {
      setCard((prev) => ({ ...prev, revision: res.data!.revision, updatedAt: res.data!.updatedAt }));
      toast.success("Card draft saved (demo)", {
        description: "Draft edits remain isolated until published. Stored in memory for this session.",
      });
    } else {
      toast.error(res.error ?? "Failed to save changes");
    }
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
            <div className="flex items-center gap-2">
              <h1 className="type-h4">{card.name}</h1>
              <StatusBadge status={card.status} />
            </div>
            <p className="text-xs text-muted-foreground">Simple Card Editor · /{card.slug}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/dashboard/cards/${card.id}/advanced-editor`}>
              <Sliders /> Advanced Editor
            </Link>
          </Button>
          <Button size="sm" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>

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
                />
                <FileUploader
                  variant="avatar"
                  label="Company Logo"
                  value={card.business.logoUrl}
                  onChange={(url) => setCard((c) => ({ ...c, business: { ...c.business, logoUrl: url } }))}
                />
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
                  <Label htmlFor="se-tagline">Tagline</Label>
                  <Input
                    id="se-tagline"
                    value={card.business.tagline ?? ""}
                    onChange={(e) => setCard((c) => ({ ...c, business: { ...c.business, tagline: e.target.value } }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="se-bio">Bio / Description</Label>
                <Textarea
                  id="se-bio"
                  rows={4}
                  value={card.profile.bio}
                  onChange={(e) => setCard((c) => ({ ...c, profile: { ...c.profile, bio: e.target.value } }))}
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
                <Label htmlFor="se-addr">Business Address</Label>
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
                              {p}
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

            {/* Tab 3: Services, Products, Gallery & Portfolio */}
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
                  <div key={p.id} className="flex items-center gap-2 rounded-xl border bg-subtle p-3">
                    <Input
                      value={p.name}
                      onChange={(e) =>
                        setCard((c) => ({
                          ...c,
                          products: c.products.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)),
                        }))
                      }
                    />
                    <Input
                      value={p.price ?? ""}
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
                ))}
              </div>

              {/* Portfolio */}
              <div className="space-y-3 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h2 className="type-h4">Portfolio &amp; Gallery ({card.portfolio.length})</h2>
                  <div className="flex gap-2">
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
                </div>
                {card.portfolio.map((pf, idx) => (
                  <div key={pf.id} className="flex items-center gap-2 rounded-xl border bg-subtle p-3">
                    <Input
                      value={pf.title}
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
                ))}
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
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="size-3.5" /> Live Card Preview
              </span>
              <Link href={`/v/${card.slug}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                <Eye className="size-3.5" /> Public page
              </Link>
            </div>
            <div className="mx-auto max-w-[380px] overflow-hidden rounded-[2rem] border-4 border-foreground/85 bg-background shadow-lg">
              <div className="max-h-[640px] overflow-y-auto scrollbar-none">
                <BusinessCardRenderer card={card} template={tpl} interactive={false} compact />
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
