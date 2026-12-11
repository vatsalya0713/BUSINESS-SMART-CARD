"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuCircleCheck as CheckCircle2, LuLoaderCircle as Loader2, LuSend as Send } from "react-icons/lu";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { SelectField, TextField, TextareaField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { submitPublicContactSchema } from "@/lib/validations";
import { services } from "@/services";

type ContactValues = z.infer<typeof submitPublicContactSchema>;

export function ContactForm() {
  const [sent, setSent] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(submitPublicContactSchema),
    defaultValues: { name: "", email: "", phone: "", topic: "sales", message: "" },
  });

  async function onSubmit(values: ContactValues) {
    const res = await services.support.submitPublicContact(values);
    if (!res.ok) {
      toast.error(res.error ?? "Unable to send message");
      return;
    }
    setSent(true);
    reset();
    toast.success("Message received (Demo)", { description: "Handled via SupportService mock mode." });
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
