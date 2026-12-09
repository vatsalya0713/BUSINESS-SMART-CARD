"use client";

import { Nfc, QrCode } from "lucide-react";
import { useState } from "react";

const FINISHES = [
  { id: "matte", name: "Matte Black PVC", price: "₹799", bg: "#111827", text: "#FFFFFF", accent: "#3B82F6" },
  { id: "metal", name: "Brushed Metal Black", price: "₹2,499", bg: "#090D16", text: "#F8FAFC", accent: "#C9A96E" },
  { id: "gold", name: "Champagne Gold Metal", price: "₹2,999", bg: "#2B2418", text: "#FBF6EC", accent: "#E8C67A" },
  { id: "bamboo", name: "Natural Bamboo", price: "₹899", bg: "#D6BC96", text: "#2A1F14", accent: "#7C2D12" },
] as const;

export function NfcShowcase() {
  const [selected, setSelected] = useState<(typeof FINISHES)[number]>(FINISHES[0]);

  return (
    <div className="grid items-center gap-8 rounded-2xl border bg-card p-6 shadow-sm lg:grid-cols-2 lg:p-10">
      <div className="space-y-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border bg-subtle px-3 py-1 text-xs font-medium">
          <Nfc className="size-3.5 text-primary" /> Tap &amp; Scan Hardware
        </span>
        <h3 className="type-h2">One physical NFC card. Infinite updates.</h3>
        <p className="type-body text-muted-foreground">
          Tap your card on any iPhone or Android device — or let prospects scan the laser-etched QR code on the back. Your digital identity opens instantly in their browser.
        </p>

        <div className="flex flex-wrap gap-2">
          {FINISHES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelected(f)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                selected.id === f.id ? "border-primary bg-primary/10 text-primary" : "bg-subtle text-muted-foreground hover:text-foreground"
              }`}
            >
              {f.name} · {f.price}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center">
        <div
          className="relative flex aspect-[1.586/1] w-full max-w-sm flex-col justify-between rounded-2xl p-6 shadow-xl transition-colors duration-300"
          style={{ backgroundColor: selected.bg, color: selected.text }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-[0.18em] uppercase opacity-75">Business Smart Card</span>
            <Nfc className="size-6" style={{ color: selected.accent }} />
          </div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-lg font-semibold">Aditi Sharma</p>
              <p className="text-xs opacity-75">Northstar Growth Partners</p>
              <p className="mt-1 font-mono text-[11px]" style={{ color: selected.accent }}>
                /v/aditi-sharma
              </p>
            </div>
            <div className="rounded-lg bg-white p-1.5 text-navy">
              <QrCode className="size-10" />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {selected.name} — {selected.price} one-time (demo catalogue preview)
        </p>
      </div>
    </div>
  );
}
