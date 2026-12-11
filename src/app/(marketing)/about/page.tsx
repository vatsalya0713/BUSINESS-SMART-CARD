import type { Metadata } from "next";
import Link from "next/link";
import { LuBuilding2 as Building2, LuGlobe as Globe, LuShieldCheck as ShieldCheck, LuUsers as Users } from "react-icons/lu";

import { PageHeader } from "@/components/shared/states";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "About",
  description: "About Business Smart Card — building a modern Digital Business Identity Platform for India and global teams.",
};

const VALUES = [
  { icon: Globe, title: "India-first, global-ready", body: "Built around WhatsApp, UPI-era businesses and Indian price clarity, architected for multi-currency and multi-language scale." },
  { icon: ShieldCheck, title: "Privacy & safety by design", body: "No arbitrary user HTML/JS execution, strict URL sanitisation on every public profile and zero public exposure of private workspace data." },
  { icon: Users, title: "Built for teams & solo pros", body: "Whether you are an independent doctor or a 500-person enterprise, every card carries the same polish and speed." },
  { icon: Building2, title: "Sustainable craft", body: "Replacing single-use paper cards with durable NFC hardware and evergreen digital links." },
];

export default function AboutPage() {
  return (
    <div className="container-page py-12 sm:py-16 space-y-14">
      <PageHeader
        eyebrow="About Us"
        title="Modernising how businesses introduce themselves"
        description="Business Smart Card is a Digital Business Identity Platform built in Bengaluru for professionals, SMBs and enterprise teams."
      />

      <div className="grid gap-6 md:grid-cols-2">
        {VALUES.map((v) => {
          const Icon = v.icon;
          return (
            <div key={v.title} className="rounded-2xl border bg-card p-6 shadow-xs">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
              <h2 className="type-h3 mt-4">{v.title}</h2>
              <p className="type-body-sm mt-2 text-muted-foreground">{v.body}</p>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border bg-subtle p-8 text-center">
        <h2 className="type-h2">Want to see Business Smart Card in action?</h2>
        <p className="type-body-sm mx-auto mt-2 max-w-lg text-muted-foreground">
          Explore our live public cards or jump straight into the interactive dashboard demo.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/templates">Explore Templates</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/contact">Contact Team</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
