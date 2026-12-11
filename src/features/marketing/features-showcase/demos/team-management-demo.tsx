"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LuBuilding2 as Building2, LuShieldCheck as ShieldCheck } from "react-icons/lu";

const TEAM_MEMBERS = [
  { id: "m1", name: "Rohan Kapoor", role: "Owner", dept: "Leadership", initials: "RK" },
  { id: "m2", name: "Neha Kulkarni", role: "Admin", dept: "Leadership", initials: "NK" },
  { id: "m3", name: "Arjun Malhotra", role: "Manager", dept: "Sales", initials: "AM" },
  { id: "m4", name: "Zoya Khan", role: "Employee", dept: "Sales", initials: "ZK" },
] as const;

const DEPTS = ["All", "Leadership", "Sales"] as const;

export function TeamManagementDemo() {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [deptFilter, setDeptFilter] = useState<(typeof DEPTS)[number]>("All");

  const visibleMembers =
    deptFilter === "All" ? TEAM_MEMBERS : TEAM_MEMBERS.filter((m) => m.dept === deptFilter);

  return (
    <div
      data-testid="demo-team-management"
      className="flex flex-col justify-between gap-2.5 rounded-xl border border-[#E9DDCC] bg-gradient-to-br from-[#FFFDF9] via-[#F7F4ED] to-[#ECE3D3] p-3.5 dark:border-border dark:from-secondary/60 dark:to-background"
    >
      {/* Org Workspace Header + Dept Filter */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9DDCC] pb-2 dark:border-border">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-lg bg-[#101F3C] text-[#E4C57A]">
            <Building2 className="size-3.5" />
          </span>
          <div>
            <p className="text-[11px] font-semibold text-[#101F3C] dark:text-foreground">
              Meridian Advisory Org
            </p>
            <p className="text-[9px] text-[#81786D]">Brand lock & RBAC active</p>
          </div>
        </div>

        <div className="flex gap-1">
          {DEPTS.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setDeptFilter(dept)}
              className={`rounded-full border px-2 py-0.5 text-[9.5px] font-medium transition ${
                deptFilter === dept
                  ? "border-[#101F3C] bg-[#101F3C] text-white dark:border-[#C69A43] dark:bg-[#C69A43] dark:text-[#101F3C]"
                  : "border-[#E9DDCC] bg-white text-[#252525] dark:border-border dark:bg-card dark:text-foreground"
              }`}
            >
              {dept}
            </button>
          ))}
        </div>
      </div>

      {/* Member Cards Grid */}
      <div className="grid gap-1.5 sm:grid-cols-2">
        {visibleMembers.map((member, idx) => (
          <motion.div
            key={member.id}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22, delay: idx * 0.04 }}
            className="flex items-center justify-between gap-1.5 rounded-lg border border-[#E9DDCC] bg-white p-2 dark:border-border dark:bg-card"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#101F3C]/10 text-[9px] font-bold text-[#101F3C] dark:bg-secondary dark:text-gold-light">
                {member.initials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold text-[#101F3C] dark:text-foreground">
                  {member.name}
                </p>
                <p className="truncate text-[8.5px] text-[#81786D]">{member.dept}</p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full border border-[#C69A43]/35 bg-[#FFF9F1] px-1.5 py-0.5 text-[8px] font-semibold text-[#8A5A1A] dark:bg-secondary dark:text-[#E4C57A]">
              <ShieldCheck className="size-2.5 text-[#C69A43]" />
              {member.role}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
