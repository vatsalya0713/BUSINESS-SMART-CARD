"use client";

import { ArrowLeft, ArrowRight, Building2, Check, Loader2, Monitor, Save, Smartphone, User as UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { FileUploader } from "@/components/shared/file-uploader";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { ALL_SECTION_TYPES, buildSections, weekdayHours } from "@/config/card-defaults";
import { categoryLabel } from "@/config/template-categories";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { TemplateThumbnail } from "@/features/templates/components/template-thumbnail";
import { slugify } from "@/lib/format";
import { isValidEmail, normalisePhone, toSafeWebUrl } from "@/lib/safe-url";
import { services } from "@/services";
import type {
  AccountType,
  BusinessCard,
  BusinessCategory,
  CardSectionType,
  SocialPlatform,
  TemplateDefinition,
} from "@/types";
import { cn } from "@/lib/utils";

const WIZARD_STEPS = [
  "Account identity",
  "Business category",
  "Choose template",
  "Personal info",
  "Business info",
  "Contact details",
  "Social links",
  "Additional sections",
  "Live preview",
  "Save draft",
];

const CATEGORIES: { value: BusinessCategory; label: string }[] = [
  { value: "doctor", label: "Doctor" },
  { value: "lawyer", label: "Lawyer" },
  { value: "freelancer", label: "Freelancer" },
  { value: "real-estate", label: "Real Estate" },
  { value: "consultant", label: "Consultant" },
  { value: "agency", label: "Agency" },
  { value: "corporate", label: "Corporate" },
  { value: "education", label: "Education" },
  { value: "healthcare", label: "Healthcare" },
  { value: "other", label: "Other" },
];

export function CardWizard({
  initialTemplateId,
  initialTemplates,
  activeOrganizationId,
}: {
  initialTemplateId?: string;
  initialTemplates?: TemplateDefinition[];
  activeOrganizationId?: string;
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState<TemplateDefinition[]>(initialTemplates ?? []);
  const validInitialTemplate = templates.some((t) => t.id === initialTemplateId)
    ? initialTemplateId!
    : templates[0]?.id ?? "aurora";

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

  const [step, setStep] = useState(0);
  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [category, setCategory] = useState<BusinessCategory>("consultant");
  const [templateId, setTemplateId] = useState(validInitialTemplate);
  const [fullName, setFullName] = useState("Aditi Sharma");
  const [designation, setDesignation] = useState("Growth Strategy Consultant");
  const [bio, setBio] = useState("Helping ambitious startups design repeatable growth systems.");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [companyName, setCompanyName] = useState("Northstar Growth Partners");
  const [tagline, setTagline] = useState("Clarity for ambitious founders.");
  const [phone, setPhone] = useState("+91 98765 43210");
  const [whatsapp, setWhatsapp] = useState("+91 98765 43210");
  const [email, setEmail] = useState("aditi@northstargrowth.in");
  const [website, setWebsite] = useState("https://northstargrowth.in");
  const [address, setAddress] = useState("Bandra West, Mumbai");
  const [slug, setSlug] = useState("aditi-sharma-new");
  const [socials, setSocials] = useState<{ platform: SocialPlatform; url: string }[]>([
    { platform: "linkedin", url: "https://linkedin.com/in/aditisharma" },
    { platform: "instagram", url: "https://instagram.com/aditi.growth" },
  ]);
  const [enabledSections, setEnabledSections] = useState<CardSectionType[]>([
    "about",
    "contact",
    "services",
    "enquiry",
    "social",
  ]);
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [stepError, setStepError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const progress = Math.round(((step + 1) / WIZARD_STEPS.length) * 100);

  const draftCard: BusinessCard = useMemo(
    () => ({
      id: "draft_preview",
      slug: slug || slugify(fullName) || "new-card",
      ownerId: "",
      ownershipType: accountType === "organization" ? "organization" : "individual",
      organizationId: accountType === "organization" ? activeOrganizationId : undefined,
      name: `${fullName} — ${companyName || "Card"}`,
      templateId,
      status: "draft",
      visibility: "public",
      accountType,
      profile: { fullName, designation, bio, photoUrl },
      business: { companyName, tagline, category },
      contact: { phone, whatsapp, email, website, address, mapQuery: address },
      socials: socials.filter((s) => s.url.trim()),
      sections: buildSections(
        enabledSections,
        ALL_SECTION_TYPES.filter((t) => !enabledSections.includes(t)),
      ),
      services: [
        { id: "s1", title: "Consultation Session", description: "60-minute advisory & strategy call.", price: "₹2,500" },
      ],
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: weekdayHours(),
      theme: {},
      stats: { views: 0, scans: 0, leads: 0, saves: 0 },
      createdAt: "2026-12-09T10:00:00+05:30",
      updatedAt: "2026-12-09T10:00:00+05:30",
    }),
    [accountType, activeOrganizationId, address, bio, category, companyName, designation, email, enabledSections, fullName, phone, photoUrl, slug, socials, tagline, templateId, website, whatsapp],
  );

  function validateCurrentStep() {
    setStepError(null);
    if (step === 3 && (fullName.trim().length < 2 || designation.trim().length < 2)) {
      setStepError("Please enter your full name and designation.");
      return false;
    }
    if (step === 4 && companyName.trim().length < 2) {
      setStepError("Please enter your company or brand name.");
      return false;
    }
    if (step === 5) {
      if (phone && !normalisePhone(phone)) {
        setStepError("Enter a valid phone number (e.g. +91 98765 43210).");
        return false;
      }
      if (email && !isValidEmail(email)) {
        setStepError("Enter a valid email address.");
        return false;
      }
      if (website && !toSafeWebUrl(website)) {
        setStepError("Enter a valid website URL.");
        return false;
      }
    }
    return true;
  }

  function next() {
    if (!validateCurrentStep()) return;
    setStep((s) => Math.min(s + 1, WIZARD_STEPS.length - 1));
  }

  async function saveDraft(publish = false) {
    setSaving(true);
    const selectedTpl = templates.find((t) => t.id === templateId);
    const res = await services.cards.create({
      slug: draftCard.slug,
      ownerId: "",
      ownershipType: accountType === "organization" ? "organization" : "individual",
      organizationId: accountType === "organization" ? activeOrganizationId : undefined,
      name: draftCard.name,
      templateId,
      templateVersion: selectedTpl?.version ?? "1.0.0",
      status: publish ? "published" : "draft",
      visibility: "public",
      accountType,
      profile: draftCard.profile,
      business: draftCard.business,
      contact: draftCard.contact,
      socials: draftCard.socials,
      sections: draftCard.sections,
      services: draftCard.services,
      products: [],
      gallery: [],
      portfolio: [],
      testimonials: [],
      hours: draftCard.hours,
      theme: {},
    });
    setSaving(false);
    if (res.ok && res.data) {
      toast.success(publish ? "Card published (demo)" : "Draft saved (demo)", {
        description: "In Phase 1 changes live in memory for this session.",
      });
      router.push(`/dashboard/cards/${res.data.id}/edit`);
    }
  }

  const toggleSection = (type: CardSectionType) => {
    setEnabledSections((prev) => (prev.includes(type) ? prev.filter((x) => x !== type) : [...prev, type]));
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Guided Builder"
        title="Create New Business Card"
        description="Follow the 10-step wizard to configure your identity, choose a template and preview live."
        actions={<span className="text-xs text-muted-foreground">Autosave-ready local state</span>}
      />

      <div className="rounded-2xl border bg-card p-5 shadow-xs sm:p-8">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
            <span>
              Step {step + 1} of {WIZARD_STEPS.length}: <strong className="text-foreground">{WIZARD_STEPS[step]}</strong>
            </span>
            <span className="tabular-nums">{progress}%</span>
          </div>
          <Progress value={progress} aria-label="Card creation progress" />
        </div>

        <div className="mt-7 min-h-[320px]">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="type-h3">1. Choose account identity</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {[
                  { id: "individual" as const, icon: UserIcon, title: "Individual Card", desc: "Personal brand, practitioner or freelancer profile." },
                  { id: "organization" as const, icon: Building2, title: "Organization Card", desc: "Company-backed card for employees & teams." },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAccountType(opt.id)}
                      className={cn(
                        "rounded-xl border p-5 text-left transition-all",
                        accountType === opt.id ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "hover:bg-subtle",
                      )}
                    >
                      <Icon className="size-5 text-primary" />
                      <p className="mt-3 font-semibold">{opt.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{opt.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="type-h3">2. Select business category</h2>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCategory(c.value)}
                    className={cn(
                      "rounded-xl border px-3.5 py-3 text-left text-sm font-medium",
                      category === c.value ? "border-primary bg-primary/10 text-primary" : "hover:bg-subtle",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="type-h3">3. Choose a template</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {templates.map((tpl) => {
                  const selected = templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setTemplateId(tpl.id)}
                      className={cn(
                        "overflow-hidden rounded-xl border text-left transition-all",
                        selected ? "border-primary ring-2 ring-primary/25" : "hover:border-foreground/30",
                      )}
                    >
                      <TemplateThumbnail template={tpl} />
                      <div className="flex items-center justify-between p-3">
                        <div>
                          <p className="text-sm font-semibold">{tpl.name}</p>
                          <p className="text-[11px] text-muted-foreground">{categoryLabel(tpl.category)}</p>
                        </div>
                        <StatusBadge status={tpl.tier} dot={false} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="max-w-xl space-y-4">
              <h2 className="type-h3">4. Personal information</h2>
              <FileUploader variant="avatar" label="Profile Photo" value={photoUrl} onChange={(u) => setPhotoUrl(u)} />
              <div className="space-y-1.5">
                <Label htmlFor="wiz-name">Full Name *</Label>
                <Input
                  id="wiz-name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    setSlug(slugify(e.target.value));
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-desig">Designation / Role *</Label>
                <Input id="wiz-desig" value={designation} onChange={(e) => setDesignation(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-bio">Short Bio</Label>
                <Textarea id="wiz-bio" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="max-w-xl space-y-4">
              <h2 className="type-h3">5. Business information</h2>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-company">Company / Practice Name *</Label>
                <Input id="wiz-company" value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-tagline">Tagline</Label>
                <Input id="wiz-tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="max-w-xl space-y-4">
              <h2 className="type-h3">6. Contact details &amp; public URL</h2>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-slug">Public Slug (/v/slug)</Label>
                <Input id="wiz-slug" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} className="font-mono text-xs" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="wiz-phone">Phone</Label>
                  <Input id="wiz-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wiz-wa">WhatsApp</Label>
                  <Input id="wiz-wa" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="wiz-email">Email</Label>
                  <Input id="wiz-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wiz-web">Website</Label>
                  <Input id="wiz-web" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-addr">Business Address</Label>
                <Input id="wiz-addr" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="max-w-xl space-y-4">
              <h2 className="type-h3">7. Social links</h2>
              {socials.map((s, idx) => (
                <div key={`${s.platform}-${idx}`} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-xs font-medium capitalize">{s.platform}</span>
                  <Input
                    value={s.url}
                    onChange={(e) =>
                      setSocials((prev) => prev.map((row, i) => (i === idx ? { ...row, url: e.target.value } : row)))
                    }
                    placeholder={`https://${s.platform}.com/...`}
                  />
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSocials((prev) => [...prev, { platform: "twitter", url: "" }])}
              >
                Add social link
              </Button>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <h2 className="type-h3">8. Select additional sections</h2>
              <p className="type-body-sm text-muted-foreground">Choose which sections start visible on your card. You can reorder them anytime in the editor.</p>
              <div className="grid gap-2.5 sm:grid-cols-3">
                {ALL_SECTION_TYPES.map((sec) => {
                  const checked = enabledSections.includes(sec);
                  return (
                    <label
                      key={sec}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border bg-subtle px-3.5 py-3 text-sm font-medium capitalize"
                    >
                      <Checkbox checked={checked} onCheckedChange={() => toggleSection(sec)} />
                      {sec}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {step === 8 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="type-h3">9. Preview your card</h2>
                <div className="inline-flex rounded-lg border bg-subtle p-1">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("mobile")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                      previewDevice === "mobile" ? "bg-card shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    <Smartphone className="size-3.5" /> Mobile
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice("desktop")}
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                      previewDevice === "desktop" ? "bg-card shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    <Monitor className="size-3.5" /> Desktop
                  </button>
                </div>
              </div>
              <div className="max-h-[520px] overflow-y-auto rounded-xl border bg-subtle p-4">
                <div className={`mx-auto overflow-hidden rounded-2xl border shadow-md ${previewDevice === "mobile" ? "max-w-[380px]" : "max-w-2xl"}`}>
                  <BusinessCardRenderer card={draftCard} template={templates.find((t) => t.id === templateId)} interactive={false} compact={previewDevice === "mobile"} />
                </div>
              </div>
            </div>
          )}

          {step === 9 && (
            <div className="mx-auto max-w-lg py-6 text-center space-y-4">
              <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-success/15 text-success">
                <Check className="size-6" />
              </div>
              <h2 className="type-h2">Ready to save your card</h2>
              <p className="type-body-sm text-muted-foreground">
                Save as a draft to refine in the Simple or Advanced Editor, or publish immediately to <span className="font-mono">/v/{draftCard.slug}</span>.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Button size="lg" variant="outline" disabled={saving} onClick={() => saveDraft(false)}>
                  {saving && <Loader2 className="animate-spin" />}
                  <Save /> Save Draft
                </Button>
                <Button size="lg" disabled={saving} onClick={() => saveDraft(true)}>
                  {saving && <Loader2 className="animate-spin" />}
                  Publish Now
                </Button>
              </div>
            </div>
          )}

          {stepError && (
            <p role="alert" className="mt-4 text-xs font-medium text-destructive">
              {stepError}
            </p>
          )}
        </div>

        <div className="mt-8 flex items-center justify-between border-t pt-5">
          <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <ArrowLeft /> Back
          </Button>
          {step < WIZARD_STEPS.length - 1 && (
            <Button type="button" onClick={next}>
              Next <ArrowRight />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
