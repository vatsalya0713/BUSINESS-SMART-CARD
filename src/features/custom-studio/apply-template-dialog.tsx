"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LuArrowRight as ArrowRight, LuLoaderCircle as Loader2, LuSparkles as Sparkles } from "react-icons/lu";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { slugify } from "@/lib/format";
import { services } from "@/services";
import type { CustomCardTemplate, OrganizationMembership } from "@/types";

export function ApplyTemplateDialog({
  open,
  onOpenChange,
  template,
  writableOrganizations,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: CustomCardTemplate | null;
  writableOrganizations: OrganizationMembership[];
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [designation, setDesignation] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [cardName, setCardName] = useState("");
  const [slug, setSlug] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [ownershipType, setOwnershipType] = useState<"individual" | "organization">("individual");
  const [organizationId, setOrganizationId] = useState(writableOrganizations[0]?.organizationId ?? "");
  const [submitting, setSubmitting] = useState(false);

  if (!template) return null;

  async function handleApply(e: React.FormEvent) {
    e.preventDefault();
    if (!template) return;
    const cleanSlug = slugify(slug || fullName || template.name);
    if (cleanSlug.length < 3) {
      toast.error("Provide a public slug with at least 3 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await services.customStudio.applyTemplateToNewCard({
        customTemplateId: template.id,
        cardName: cardName.trim() || `${fullName.trim()} Card`,
        slug: cleanSlug,
        ownershipType,
        organizationId: ownershipType === "organization" ? organizationId : undefined,
        fullName: fullName.trim(),
        designation: designation.trim(),
        companyName: companyName.trim(),
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
      });

      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Unable to apply template to new card.");
        return;
      }

      toast.success(`Created draft card from "${template.name}". Original template stays untouched.`);
      onOpenChange(false);
      router.push(`/dashboard/cards/${res.data.id}/edit`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#101F3C]">
            <Sparkles className="size-4 text-[#C69A43]" />
            Apply Template to New Card
          </DialogTitle>
          <DialogDescription>
            Creates a new independent card draft using <strong>{template.name}</strong>. Future edits to the new card never mutate your saved template.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleApply} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="apply-full-name">Person Full Name *</Label>
              <Input
                id="apply-full-name"
                value={fullName}
                onChange={(e) => {
                  const v = e.target.value;
                  setFullName(v);
                  if (!cardName) setCardName(`${v} Card`);
                  if (!slug) setSlug(slugify(v));
                }}
                placeholder="e.g. Rohan Verma"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apply-designation">Designation</Label>
              <Input
                id="apply-designation"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="Managing Director"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="apply-company">Company / Studio</Label>
              <Input
                id="apply-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Verma Partners"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apply-slug">Public Card Slug *</Label>
              <Input
                id="apply-slug"
                className="font-mono text-xs"
                value={slug}
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder="rohan-verma"
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="apply-phone">Phone / WhatsApp</Label>
              <Input
                id="apply-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apply-email">Work Email</Label>
              <Input
                id="apply-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@vermapartners.in"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="apply-card-title">Draft Title</Label>
              <Input
                id="apply-card-title"
                value={cardName}
                onChange={(e) => setCardName(e.target.value)}
                placeholder="Rohan Verma Card"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="apply-ownership">Card Ownership</Label>
              <Select
                value={ownershipType}
                onValueChange={(v) => setOwnershipType(v as "individual" | "organization")}
              >
                <SelectTrigger id="apply-ownership">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="individual">Personal Card</SelectItem>
                  {writableOrganizations.length > 0 && (
                    <SelectItem value="organization">Organization Card</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          {ownershipType === "organization" && writableOrganizations.length > 0 && (
            <div className="space-y-1.5">
              <Label>Organization</Label>
              <Select value={organizationId} onValueChange={setOrganizationId}>
                <SelectTrigger>
                  <SelectValue />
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
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="bg-[#101F3C] text-white hover:bg-[#192F59]"
            >
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
              Create Draft Card
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
