"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuCopy as Copy, LuDownload as Download, LuMail as Mail, LuMapPin as MapPin, LuPhone as Phone, LuShare2 as Share2 } from "react-icons/lu";
import { WhatsAppIcon } from "@/components/shared/social-icon";

const ACTIONS = [
  { id: "call", label: "Call", detail: "Direct dial +91 98201 44120", icon: Phone },
  { id: "whatsapp", label: "WhatsApp", detail: "Pre-filled business chat opens", icon: WhatsAppIcon },
  { id: "email", label: "Email", detail: "Opens client composer instantly", icon: Mail },
  { id: "directions", label: "Directions", detail: "Launches Maps pin location", icon: MapPin },
  { id: "vcf", label: "Save .vcf", detail: "RFC 3.0 phonebook contact", icon: Download },
  { id: "copy", label: "Copy Link", detail: "Copies /v/your-name URL", icon: Copy },
] as const;

export function ContactSharingDemo() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [selectedId, setSelectedId] = useState<string>("whatsapp");

  const active = ACTIONS.find((a) => a.id === selectedId) ?? ACTIONS[0];

  return (
    <div
      data-testid="demo-contact-sharing"
      className="flex flex-col justify-between gap-3 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#FFFDF9] via-[#F7F4ED] to-[#EDE4D4] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Compact phone header */}
      <div className="rounded-xl border border-[#E9DDCC] bg-white p-3 shadow-xs dark:border-border dark:bg-card">
        <div className="flex items-center justify-between border-b border-[#E9DDCC]/80 pb-2 dark:border-border">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-[#101F3C] text-[10px] font-bold text-[#E4C57A]">
              AM
            </span>
            <div>
              <p className="text-[11px] font-semibold text-[#101F3C] dark:text-foreground">Aarav Mehta</p>
              <p className="text-[9px] text-[#81786D]">One-tap mobile action bar</p>
            </div>
          </div>
          <Share2 className="size-3.5 text-[#C69A43]" />
        </div>

        {/* 6 Interactive Contact Action Tiles */}
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            const activeState = action.id === selectedId;
            return (
              <motion.button
                key={action.id}
                type="button"
                onMouseEnter={() => setSelectedId(action.id)}
                onClick={() => setSelectedId(action.id)}
                whileHover={prefersReducedMotion ? undefined : { y: -2 }}
                transition={{ duration: 0.16 }}
                className={`flex flex-col items-center gap-1 rounded-lg border px-2 py-2 text-[10px] font-medium transition ${
                  activeState
                    ? "border-[#C69A43] bg-[#101F3C] text-white shadow-xs dark:bg-[#C69A43] dark:text-[#101F3C]"
                    : "border-[#E9DDCC] bg-[#F7F4ED]/80 text-[#101F3C] hover:border-[#C69A43] dark:border-border dark:bg-secondary dark:text-foreground"
                }`}
              >
                <Icon className={`size-3.5 ${activeState ? "text-[#E4C57A] dark:text-[#101F3C]" : "text-[#C69A43]"}`} />
                <span>{action.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Live Feedback Pill */}
      <div className="flex items-center justify-between rounded-lg border border-[#E9DDCC] bg-white/90 px-3 py-1.5 text-[10px] dark:border-border dark:bg-card">
        <span className="font-semibold text-[#101F3C] dark:text-foreground">{active.label}</span>
        <span className="truncate text-[#81786D]">{active.detail}</span>
      </div>
    </div>
  );
}
