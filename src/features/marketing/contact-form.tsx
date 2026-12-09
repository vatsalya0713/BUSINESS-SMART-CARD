"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { SelectField, TextField, TextareaField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { emailSchema, optionalPhoneSchema } from "@/lib/validation";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required"),
  email: emailSchema,
  phone: optionalPhoneSchema,
  topic: z.string().min(1, "Select a topic"),
  message: z.string().trim().min(10, "Please share a few details"),
});

type ContactValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", phone: "", topic: "sales", message: "" },
  });

  async function onSubmit() {
    await new Promise((r) => setTimeout(r, 450));
    setSent(true);
    reset();
    toast.success("Message received (Demo)", { description: "No backend submission occurs in Phase 1." });
  }

  if (sent) {
    return (
      <div className="rounded-2xl border bg-card p-8 text-center shadow-xs">
        <CheckCircle2 className="mx-auto size-10 text-success" />
        <h2 className="type-h3 mt-4">Thanks for reaching out</h2>
        <p className="type-body-sm mt-2 text-muted-foreground">
          Your enquiry has been validated in demo mode. In production our team replies within 1 business day.
        </p>
        <Button variant="outline" className="mt-5" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 rounded-2xl border bg-card p-6 shadow-xs" noValidate>
      <TextField control={control} name="name" label="Full Name" placeholder="Aditi Sharma" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField control={control} name="email" type="email" label="Work Email" placeholder="you@company.in" required />
        <TextField control={control} name="phone" type="tel" label="Phone / WhatsApp" placeholder="+91 98765 43210" />
      </div>
      <SelectField
        control={control}
        name="topic"
        label="Topic"
        required
        options={[
          { value: "sales", label: "Enterprise & Team Plans" },
          { value: "nfc", label: "Bulk Physical NFC Cards" },
          { value: "support", label: "Product Support" },
          { value: "partnership", label: "Partnerships" },
        ]}
      />
      <TextareaField control={control} name="message" label="Message" placeholder="Tell us about your team size or requirements…" required maxLength={600} />
      <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
        {isSubmitting ? "Sending…" : "Send Message"}
      </Button>
    </form>
  );
}
