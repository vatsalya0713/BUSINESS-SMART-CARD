"use client";

import { LuArrowRight as ArrowRight, LuCircleCheck as CheckCircle2, LuNfc as Nfc, LuQrCode as QrCode } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";

const FINISHES = [
  { id: "matte", name: "Matte Black PVC", price: "₹799", bg: "#101622", text: "#F7F4ED", accent: "#C69A43" },
  { id: "metal", name: "Brushed Metal Black", price: "₹2,499", bg: "#090D16", text: "#FFFFFF", accent: "#E4C57A" },
  { id: "navy", name: "Midnight Navy Alloy", price: "₹2,499", bg: "#101F3C", text: "#F7F4ED", accent: "#E4C57A" },
  { id: "forest", name: "Forest Green Metal", price: "₹2,699", bg: "#193F32", text: "#F7F4ED", accent: "#E4C57A" },
] as const;

export function NfcShowcase() {
  const [selected, setSelected] = useState<(typeof FINISHES)[number]>(FINISHES[0]);

  return (
    <div className="grid items-center gap-10 lg:grid-cols-2">
      {/* Left: Studio NFC Product Photo + Mini Interactive Physical Finish Preview */}
      <div className="min-w-0 space-y-4">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-xl">
          {/* eslint-disable-next-line @next/next/no-img-element -- local static luxury studio image */}
          <img
            src="/images/nfc-hand-tap.png"
            alt="Hand holding a matte black and gold NFC Business Smart Card tapping a smartphone to open a digital business card profile"
            className="aspect-[16/10] w-full object-cover"
          />

          {/* Floating mini physical card material preview swatch */}
          <div
            className="absolute right-4 bottom-4 flex w-56 flex-col justify-between rounded-xl border border-white/20 p-3.5 shadow-2xl transition-colors duration-300"
            style={{ backgroundColor: selected.bg, color: selected.text }}
          >
            <div className="flex items-center justify-between text-[9px] font-semibold tracking-[0.16em] uppercase opacity-80">
              <span>{selected.name}</span>
              <Nfc className="size-3.5" style={{ color: selected.accent }} />
            </div>
            <div className="mt-4 flex items-end justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">Aditi Sharma</p>
                <p className="truncate font-mono text-[10px]" style={{ color: selected.accent }}>
                  /v/aditi-sharma
                </p>
              </div>
              <div className="rounded bg-white p-1 text-navy">
                <QrCode className="size-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Finish picker */}
        <div className="flex flex-wrap gap-2">
          {FINISHES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelected(f)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                selected.id === f.id
                  ? "border-navy bg-navy text-white dark:border-gold dark:bg-gold dark:text-navy"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.name} · {f.price}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          Sample hardware finish preview ({selected.price} catalogue reference)
        </p>
      </div>

      {/* Right: Copy & Benefits */}
      <div className="min-w-0 space-y-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-semibold tracking-[0.1em] text-[#8c6821] uppercase dark:text-gold-light">
          <Nfc className="size-3.5 text-gold" /> NFC Smart Hardware
        </span>
        <h2 className="type-h1 text-foreground">Tap. Share. Connect.</h2>
        <p className="type-body text-muted-foreground">
          Tap your precision-finished NFC card onto a compatible iPhone or Android smartphone — or let prospects scan the laser-etched dynamic QR code on the reverse. Your live profile opens immediately in their browser.
        </p>

        <ul className="space-y-3 text-sm text-card-foreground">
          {[
            "One-tap contactless sharing on compatible smartphones",
            "No app required for recipients where NFC or camera QR is supported",
            "Share digital profile, services, and vCard contact download instantly",
            "Reusable digital identity — update details online without reprinting",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-gold" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-3 pt-2">
          <Button size="lg" variant="gold" asChild>
            <Link href="/features#nfc">
              Learn About NFC Cards <ArrowRight className="size-4" />
            </Link>
          </Button>
          <Button size="lg" variant="outline" asChild className="bg-card">
            <Link href="/pricing">Compare Plan Bundles</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
