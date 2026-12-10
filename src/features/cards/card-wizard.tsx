"use client";

import { ArrowLeft, ArrowRight, Building2, Check, Loader2, Monitor, Save, Smartphone, User as UserIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { uploadCardAssetAction } from "@/app/actions/media.actions";
import { FileUploader } from "@/components/shared/file-uploader";
import { PageHeader } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ALL_SECTION_TYPES, buildSections, weekdayHours } from "@/config/card-defaults";
import { categoryLabel } from "@/config/template-categories";
import { BusinessCardRenderer } from "@/features/templates/components/card-renderer";
import { Interactive3DTemplatePreview } from "@/features/card-3d/interactive-3d-template-preview";
import { slugify } from "@/lib/format";
import { isValidEmail, normalisePhone, toSafeWebUrl } from "@/lib/safe-url";
import { isSupabaseProviderEnabled } from "@/lib/supabase/env";
import { cn } from "@/lib/utils";
import { services } from "@/services";
import type {
  AccountType,
  BusinessCard,
  BusinessCategory,
  CardSectionType,
  CardVisibility,
  OrganizationMembership,
  SocialPlatform,
  TeamMember,
  TemplateDefinition,
  User,
} from "@/types";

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
  initialUser,
  writableOrganizations = [],
  orgMembers = [],
}: {
  initialTemplateId?: string;
  initialTemplates?: TemplateDefinition[];
  activeOrganizationId?: string;
  initialUser?: User | null;
  writableOrganizations?: OrganizationMembership[];
  orgMembers?: TeamMember[];
}) {
  const router = useRouter();
  const isSupabaseMode = isSupabaseProviderEnabled();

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
  const [selectedOrgId, setSelectedOrgId] = useState<string>(
    activeOrganizationId ?? writableOrganizations[0]?.organizationId ?? "",
  );
  const [assignedMemberId, setAssignedMemberId] = useState<string>("");
  const [category, setCategory] = useState<BusinessCategory>("consultant");
  const [templateId, setTemplateId] = useState(validInitialTemplate);
  const [visibility, setVisibility] = useState<CardVisibility>("public");

  const defaultFullName = isSupabaseMode ? initialUser?.name ?? "" : "Aditi Sharma";
  const [fullName, setFullName] = useState(defaultFullName);
  const [cardTitle, setCardTitle] = useState(isSupabaseMode && defaultFullName ? `${defaultFullName} Card` : "");
  const [designation, setDesignation] = useState(isSupabaseMode ? "" : "Growth Strategy Consultant");
  const [bio, setBio] = useState(
    isSupabaseMode ? "" : "Helping ambitious startups design repeatable growth systems.",
  );
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [companyName, setCompanyName] = useState(isSupabaseMode ? "" : "Northstar Growth Partners");
  const [tagline, setTagline] = useState(isSupabaseMode ? "" : "Clarity for ambitious founders.");
  const [phone, setPhone] = useState(isSupabaseMode ? "" : "+91 98765 43210");
  const [whatsapp, setWhatsapp] = useState(isSupabaseMode ? "" : "+91 98765 43210");
  const [email, setEmail] = useState(isSupabaseMode ? initialUser?.email ?? "" : "aditi@northstargrowth.in");
  const [website, setWebsite] = useState(isSupabaseMode ? "" : "https://northstargrowth.in");
  const [address, setAddress] = useState(isSupabaseMode ? "" : "Bandra West, Mumbai");
  const [slug, setSlug] = useState(
    isSupabaseMode ? slugify(defaultFullName) || "my-business-card" : "aditi-sharma-new",
  );
  const [slugCheck, setSlugCheck] = useState<{
    slug: string;
    state: "checking" | "available" | "taken";
  } | null>(null);

  const [socials, setSocials] = useState<{ platform: SocialPlatform; url: string }[]>(
    isSupabaseMode
      ? []
      : [
          { platform: "linkedin", url: "https://linkedin.com/in/aditisharma" },
          { platform: "instagram", url: "https://instagram.com/aditi.growth" },
        ],
  );
  const [enabledSections, setEnabledSections] = useState<CardSectionType[]>([
    "about",
    "contact",
    "services",
    "enquiry",
    "social",
  ]);
  const [previewDevice, setPreviewDevice] = useState<"mobile" | "desktop">("mobile");
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const normalizedSlug = slugify(slug);
  const slugStatus: "idle" | "checking" | "available" | "taken" =
    normalizedSlug.length >= 3 && slugCheck?.slug === normalizedSlug ? slugCheck.state : "idle";

  // Debounced server slug availability check when typing slug
  useEffect(() => {
    if (normalizedSlug.length < 3) return;
    let active = true;
    const timer = setTimeout(() => {
      if (active) setSlugCheck({ slug: normalizedSlug, state: "checking" });
      services.cards
        .isSlugAvailable(normalizedSlug)
        .then((ok) => {
          if (active) setSlugCheck({ slug: normalizedSlug, state: ok ? "available" : "taken" });
        })
        .catch(() => {
          if (active) setSlugCheck(null);
        });
    }, 350);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [normalizedSlug]);

  const progress = Math.round(((step + 1) / WIZARD_STEPS.length) * 100);
  const computedName =
    cardTitle.trim() ||
    (fullName.trim() ? `${fullName.trim()}${companyName.trim() ? ` — ${companyName.trim()}` : ""}` : "My Smart Card");

  const draftCard: BusinessCard = useMemo(
    () => ({
      id: "draft_preview",
      slug: slug || slugify(fullName) || "new-card",
      ownerId: "",
      ownershipType: accountType === "organization" ? "organization" : "individual",
      organizationId: accountType === "organization" ? selectedOrgId || undefined : undefined,
      assignedMemberId:
        accountType === "organization" && assignedMemberId ? assignedMemberId : undefined,
      name: computedName,
      templateId,
      status: "draft",
      visibility,
      accountType,
      profile: { fullName, designation, bio, photoUrl },
      business: { companyName, tagline, category },
      contact: { phone, whatsapp, email, website, address, mapQuery: address },
      socials: socials.filter((s) => s.url.trim()),
      sections: buildSections(
        enabledSections,
        ALL_SECTION_TYPES.filter((t) => !enabledSections.includes(t)),
      ),
      services: isSupabaseMode
        ? []
        : [
            {
              id: "s1",
              title: "Consultation Session",
              description: "60-minute advisory & strategy call.",
              price: "₹2,500",
            },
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
    [
      accountType,
      address,
      assignedMemberId,
      bio,
      category,
      companyName,
      computedName,
      designation,
      email,
      enabledSections,
      fullName,
      isSupabaseMode,
      phone,
      photoUrl,
      selectedOrgId,
      slug,
      socials,
      tagline,
      templateId,
      visibility,
      website,
      whatsapp,
    ],
  );

  function validateCurrentStep() {
    setStepError(null);
    if (step === 0 && accountType === "organization" && !selectedOrgId) {
      setStepError("Create or select an organization workspace before creating an organization card.");
      return false;
    }
    if (step === 3 && (fullName.trim().length < 2 || designation.trim().length < 2)) {
      setStepError("Please enter your full name and designation.");
      return false;
    }
    if (step === 4 && companyName.trim().length < 2) {
      setStepError("Please enter your company or brand name.");
      return false;
    }
    if (step === 5) {
      if (slugify(slug).length < 3) {
        setStepError("Public URL slug must be at least 3 lowercase characters.");
        return false;
      }
      if (slugStatus === "taken") {
        setStepError("That public URL slug is already taken. Choose another.");
        return false;
      }
      if (phone && !normalisePhone(phone)) {
        setStepError("Enter a valid phone number (e.g. +91 98765 43210).");
        return false;
      }
      if (whatsapp && !normalisePhone(whatsapp)) {
        setStepError("Enter a valid WhatsApp number.");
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
      if (isSupabaseMode && !phone && !whatsapp && !email && !website) {
        setStepError("Provide at least one contact method (phone, WhatsApp, email, or website).");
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
    setSubmitError(null);
    const selectedTpl = templates.find((t) => t.id === templateId);
    const res = await services.cards.create({
      slug: draftCard.slug,
      ownerId: "",
      ownershipType: accountType === "organization" ? "organization" : "individual",
      organizationId: accountType === "organization" ? selectedOrgId || undefined : undefined,
      assignedMemberId:
        accountType === "organization" && assignedMemberId ? assignedMemberId : undefined,
      name: draftCard.name,
      templateId,
      templateVersion: selectedTpl?.version ?? "1.0.0",
      status: publish ? "published" : "draft",
      visibility,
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
      toast.success(
        publish
          ? isSupabaseMode
            ? "Card published live"
            : "Card published (demo)"
          : isSupabaseMode
            ? "Card draft saved"
            : "Draft saved (demo)",
        {
          description: isSupabaseMode
            ? `Redirecting to editor for /${res.data.slug}.`
            : "Changes live in memory for this demo session.",
        },
      );
      router.push(`/dashboard/cards/${res.data.id}/edit`);
      router.refresh();
    } else {
      const msg = res.error ?? "Unable to create business card.";
      setSubmitError(msg);
      toast.error(msg);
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
        actions={
          <span className="text-xs text-muted-foreground">
            {isSupabaseMode ? "Backed by PostgreSQL Drafts" : "Demo builder mode"}
          </span>
        }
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

              {accountType === "organization" && (
                <div className="max-w-lg space-y-4 rounded-xl border bg-subtle p-4">
                  {writableOrganizations.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      You do not belong to any writable organization yet. Create an organization under Team before creating an organization-owned card.
                    </p>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <Label htmlFor="wiz-org">Organization Workspace</Label>
                        <Select value={selectedOrgId} onValueChange={setSelectedOrgId}>
                          <SelectTrigger id="wiz-org">
                            <SelectValue placeholder="Select organization" />
                          </SelectTrigger>
                          <SelectContent>
                            {writableOrganizations.map((m) => (
                              <SelectItem key={m.organizationId} value={m.organizationId}>
                                {m.organizationName} ({m.role})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {orgMembers.length > 0 && (
                        <div className="space-y-1.5">
                          <Label htmlFor="wiz-assignee">Assign to Team Member (optional)</Label>
                          <Select
                            value={assignedMemberId || "unassigned"}
                            onValueChange={(v) => setAssignedMemberId(v === "unassigned" ? "" : v)}
                          >
                            <SelectTrigger id="wiz-assignee">
                              <SelectValue placeholder="Unassigned company card" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="unassigned">Unassigned company card</SelectItem>
                              {orgMembers.map((mem) => (
                                <SelectItem key={mem.id} value={mem.id}>
                                  {mem.name} · {mem.role}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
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
                        "overflow-hidden rounded-xl border bg-card text-left transition-all",
                        selected ? "border-[#C69A43] ring-2 ring-[#C69A43]/30" : "border-[#E9DDCC] hover:border-[#C69A43]/60 dark:border-border",
                      )}
                    >
                      <div className="bg-gradient-to-br from-[#F8F3EA] via-[#FFFDF9] to-[#EDE2D0] dark:from-secondary/60 dark:to-background">
                        <Interactive3DTemplatePreview
                          template={tpl}
                          interactive={false}
                          showFinishBadge={false}
                          className="rounded-none bg-transparent"
                        />
                      </div>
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
              <FileUploader
                variant="avatar"
                label="Profile Photo"
                value={photoUrl}
                onChange={(u) => setPhotoUrl(u)}
                onUploadFile={
                  isSupabaseMode
                    ? async (file) => {
                        const fd = new FormData();
                        fd.set("file", file);
                        fd.set("purpose", "avatar");
                        if (accountType === "organization" && selectedOrgId) {
                          fd.set("organizationId", selectedOrgId);
                        }
                        const res = await uploadCardAssetAction(fd);
                        return res.ok && res.data ? { url: res.data.signedUrl } : { error: res.error };
                      }
                    : undefined
                }
              />
              <div className="space-y-1.5">
                <Label htmlFor="wiz-card-title">Internal Card Title</Label>
                <Input
                  id="wiz-card-title"
                  placeholder="e.g. Dr. Ananya — Primary Clinic"
                  value={cardTitle}
                  onChange={(e) => setCardTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-name">Full Name *</Label>
                <Input
                  id="wiz-name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (!cardTitle.trim()) {
                      setSlug(slugify(e.target.value));
                    }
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
                <div className="flex items-center justify-between">
                  <Label htmlFor="wiz-slug">Public Slug (/v/slug)</Label>
                  {slugStatus === "checking" && <span className="text-xs text-muted-foreground">Checking…</span>}
                  {slugStatus === "available" && <span className="text-xs font-medium text-success">Available</span>}
                  {slugStatus === "taken" && <span className="text-xs font-medium text-destructive">Already taken</span>}
                </div>
                <Input id="wiz-slug" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} className="font-mono text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="wiz-visibility">Visibility</Label>
                <Select value={visibility} onValueChange={(v) => setVisibility(v as CardVisibility)}>
                  <SelectTrigger id="wiz-visibility">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="public">Public (indexed &amp; shareable)</SelectItem>
                    <SelectItem value="unlisted">Unlisted (direct link only, noindex)</SelectItem>
                    <SelectItem value="private">Private (owner/team preview only)</SelectItem>
                  </SelectContent>
                </Select>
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
                  <Select
                    value={s.platform}
                    onValueChange={(v) =>
                      setSocials((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, platform: v as SocialPlatform } : row)),
                      )
                    }
                  >
                    <SelectTrigger className="w-32">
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
                onClick={() => setSocials((prev) => [...prev, { platform: "linkedin", url: "" }])}
              >
                Add social link
              </Button>
            </div>
          )}

          {step === 7 && (
            <div className="space-y-4">
              <h2 className="type-h3">8. Select additional sections</h2>
              <p className="type-body-sm text-muted-foreground">
                Choose which sections start visible on your card. You can reorder them anytime in the editor.
              </p>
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
                  <BusinessCardRenderer
                    card={draftCard}
                    template={templates.find((t) => t.id === templateId)}
                    interactive={false}
                    compact={previewDevice === "mobile"}
                  />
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
                Save as a draft to refine in the Simple or Advanced Editor, or publish immediately to{" "}
                <span className="font-mono">/v/{draftCard.slug}</span>.
              </p>
              {submitError && (
                <Alert variant="destructive" className="text-left">
                  <AlertDescription>{submitError}</AlertDescription>
                </Alert>
              )}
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
