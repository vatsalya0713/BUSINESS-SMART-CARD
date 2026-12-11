"use client";

import { LuArrowLeft as ArrowLeft, LuArrowRight as ArrowRight, LuBuilding2 as Building2, LuCircleCheck as CheckCircle2, LuLoaderCircle as Loader2, LuUser as UserIcon } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { FileUploader } from "@/components/shared/file-uploader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { COUNTRIES, LANGUAGES } from "@/config/locale";
import { services } from "@/services";
import type { AccountType, BusinessCategory } from "@/types";
import { cn } from "@/lib/utils";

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

const GOALS = [
  { value: "branding", title: "Personal branding", desc: "Share your credentials and build a memorable profile." },
  { value: "promotion", title: "Business promotion", desc: "Showcase services, products, gallery and testimonials." },
  { value: "employees", title: "Employee management", desc: "Issue standardized branded cards across your team." },
  { value: "leads", title: "Lead generation", desc: "Capture enquiries via QR, NFC and WhatsApp." },
] as const;

const STEPS = ["Account type", "Basic information", "Business category", "Initial goal", "Complete"];

export function OnboardingWizard() {
  const [step, setStep] = useState(0);
  const [accountType, setAccountType] = useState<AccountType>("individual");
  const [fullName, setFullName] = useState("Aditi Sharma");
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(undefined);
  const [country, setCountry] = useState("IN");
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState<BusinessCategory>("consultant");
  const [goal, setGoal] = useState<(typeof GOALS)[number]["value"]>("branding");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const progress = Math.round(((step + 1) / STEPS.length) * 100);

  async function next() {
    setError(null);
    if (step === 1 && fullName.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (step === 3) {
      setSaving(true);
      await services.auth.completeOnboarding({
        accountType,
        fullName,
        photoUrl,
        country,
        language,
        category,
        goal,
      });
      setSaving(false);
      toast.success("Onboarding complete (Demo)");
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
      {/* Progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>
            Step {step + 1} of {STEPS.length}: <strong className="text-foreground">{STEPS[step]}</strong>
          </span>
          <span className="tabular-nums">{progress}%</span>
        </div>
        <Progress value={progress} aria-label="Onboarding progress" />
      </div>

      {/* Step Body */}
      <div className="mt-8 min-h-[270px]">
        {step === 0 && (
          <div className="space-y-4">
            <h1 className="type-h2">How will you use Business Smart Card?</h1>
            <p className="type-body-sm text-muted-foreground">You can switch or add an organization workspace later.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { id: "individual" as const, icon: UserIcon, title: "Individual", desc: "For professionals, doctors, freelancers and founders." },
                { id: "organization" as const, icon: Building2, title: "Organization", desc: "For companies, agencies and multi-member teams." },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = accountType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAccountType(opt.id)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-5 text-left transition-all",
                      active ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "hover:bg-subtle",
                    )}
                  >
                    <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </span>
                    <span className="mt-4 text-base font-semibold">{opt.title}</span>
                    <span className="mt-1 text-xs text-muted-foreground">{opt.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h1 className="type-h2">Basic information</h1>
              <p className="type-body-sm mt-1 text-muted-foreground">Used to prefill your workspace and first digital card.</p>
            </div>
            <FileUploader variant="avatar" label="Profile Photo" value={photoUrl} onChange={(u) => setPhotoUrl(u)} />
            <div className="space-y-1.5">
              <Label htmlFor="onb-name">Full Name *</Label>
              <Input id="onb-name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Aditi Sharma" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="onb-country">Country</Label>
                <Select value={country} onValueChange={setCountry}>
                  <SelectTrigger id="onb-country" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="onb-lang">Preferred Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger id="onb-lang" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l.code} value={l.code}>
                        {l.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h1 className="type-h2">Select your business category</h1>
            <p className="type-body-sm text-muted-foreground">We&apos;ll highlight matching templates for your profession.</p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={cn(
                    "rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-colors",
                    category === c.value ? "border-primary bg-primary/10 text-primary" : "hover:bg-subtle",
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h1 className="type-h2">What is your primary goal?</h1>
            <p className="type-body-sm text-muted-foreground">Helps tailor your dashboard quick actions.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGoal(g.value)}
                  className={cn(
                    "rounded-xl border p-4 text-left transition-all",
                    goal === g.value ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "hover:bg-subtle",
                  )}
                >
                  <p className="text-sm font-semibold">{g.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{g.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="py-4 text-center space-y-4">
            <CheckCircle2 className="mx-auto size-12 text-success" />
            <h1 className="type-h2">You&apos;re all set, {fullName}!</h1>
            <p className="type-body-sm mx-auto max-w-md text-muted-foreground">
              Your <span className="capitalize font-medium text-foreground">{accountType}</span> profile for{" "}
              <span className="capitalize font-medium text-foreground">{category.replace("-", " ")}</span> is ready in demo mode.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button size="lg" asChild>
                <Link href="/dashboard/cards/create">Create Your First Card</Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/dashboard">Go to Dashboard</Link>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Footer navigation */}
      {step < 4 && (
        <div className="mt-8 flex items-center justify-between border-t pt-5">
          <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            <ArrowLeft /> Previous
          </Button>
          <Button type="button" onClick={next} disabled={saving}>
            {saving && <Loader2 className="animate-spin" />}
            {step === 3 ? "Complete Setup" : "Next"} <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  );
}
