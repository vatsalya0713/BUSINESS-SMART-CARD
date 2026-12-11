import type { Metadata } from "next";
import { LuMail as Mail, LuMapPin as MapPin, LuPhone as Phone } from "react-icons/lu";

import { PageHeader } from "@/components/shared/states";
import { siteConfig } from "@/config/site";
import { ContactForm } from "@/features/marketing/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact the Business Smart Card sales and support team in Bengaluru.",
};

export default function ContactPage() {
  return (
    <div className="container-page py-12 sm:py-16">
      <PageHeader
        eyebrow="Get in Touch"
        title="Talk to our team"
        description="Questions about Enterprise plans, custom domains or bulk NFC card orders? We are happy to help."
      />

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_420px]">
        <ContactForm />

        <aside className="space-y-4">
          <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
            <h2 className="type-h4">Direct Channels</h2>
            <div className="space-y-3 text-sm">
              <p className="flex items-start gap-2.5">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <span className="block font-medium">Sales &amp; Support</span>
                  <span className="text-muted-foreground">{siteConfig.supportEmail}</span>
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <span className="block font-medium">Phone (Mon–Sat, 10 AM–6 PM IST)</span>
                  <span className="text-muted-foreground">{siteConfig.phone}</span>
                </span>
              </p>
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  <span className="block font-medium">Bengaluru Office</span>
                  <span className="text-muted-foreground">{siteConfig.address}</span>
                </span>
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
