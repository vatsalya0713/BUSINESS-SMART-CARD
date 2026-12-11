import type { Metadata } from "next";
import Link from "next/link";
import { LuCircleCheck as CheckCircle2, LuQrCode as QrCode } from "react-icons/lu";

import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";

export const metadata: Metadata = {
  title: { default: "Account", template: "%s · Business Smart Card" },
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: Brand panel (desktop) */}
      <aside className="hidden flex-col justify-between border-r bg-midnight p-10 text-white lg:flex">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-[15px] font-semibold text-white">
            <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-xs font-bold">B</span>
            Business Smart Card
          </Link>
          <span className="rounded-full border border-white/15 px-3 py-1 text-xs text-slate-300">Phase 1 UI Preview</span>
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="type-h1 text-white">Your Business Identity. One Smart Card.</h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Create digital cards in minutes, track every QR scan and WhatsApp tap, and manage employee cards from one workspace.
          </p>

          <div className="rounded-2xl border border-white/10 bg-white/5 p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-blue-300">Northstar Growth Partners</p>
                <p className="mt-1 text-base font-semibold">Aditi Sharma</p>
                <p className="text-xs text-slate-300">Growth Strategy Consultant</p>
              </div>
              <div className="rounded-lg bg-white p-1.5 text-navy">
                <QrCode className="size-9" />
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="size-3.5 text-emerald-400" /> 16 templates
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="size-3.5 text-emerald-400" /> Smart QR &amp; NFC
              </span>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          Need help?{" "}
          <Link href="/contact" className="text-white underline underline-offset-2">
            Contact support
          </Link>
        </p>
      </aside>

      {/* Right: Auth card */}
      <div className="flex flex-col bg-subtle">
        <header className="flex items-center justify-between px-4 py-4 sm:px-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <Link href="/dashboard" className="text-xs font-medium text-muted-foreground hover:text-foreground">
              Demo Dashboard
            </Link>
            <ThemeToggle />
          </div>
        </header>
        <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
