import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { OnboardingWizard } from "@/features/onboarding/onboarding-wizard";

export const metadata: Metadata = {
  title: "Onboarding",
  robots: { index: false, follow: false },
};

export default function OnboardingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-subtle">
      <header className="border-b bg-background px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-xs font-medium text-muted-foreground hover:text-foreground">
              Skip to dashboard
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-10">
        <OnboardingWizard />
      </main>
    </div>
  );
}
