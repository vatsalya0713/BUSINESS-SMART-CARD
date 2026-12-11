"use client";

import { LuArrowUpRight as ArrowUpRight, LuCircleCheck as CheckCircle2, LuEye as Eye, LuFilePenLine as FileEdit, LuIdCard as IdCard, LuInbox as Inbox, LuLayoutTemplate as LayoutTemplate, LuPlus as Plus, LuQrCode as QrCode, LuUsers as Users } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";

import { AreaChart } from "@/components/charts";
import { StatCard } from "@/components/shared/stat-card";
import { DemoDataNotice, EmptyState, PageHeader, SectionCard } from "@/components/shared/states";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { formatRelative } from "@/lib/format";
import type { ActivityItem, AnalyticsReport, BusinessCard, Lead, User } from "@/types";

export function DashboardOverviewClient({
  user,
  cards,
  report,
  recentLeads,
  activity,
}: {
  user: User | null;
  cards: BusinessCard[];
  report: AnalyticsReport;
  recentLeads: Lead[];
  activity: ActivityItem[];
}) {
  const [previewEmpty, setPreviewEmpty] = useState(false);

  const isDemo = report.isDemoData;
  const totalCards = previewEmpty ? 0 : cards.length;
  const publishedCards = previewEmpty ? 0 : cards.filter((c) => c.status === "published").length;
  const draftCards = previewEmpty ? 0 : cards.filter((c) => c.status === "draft" || c.status === "unpublished").length;

  const totalViews = previewEmpty ? 0 : cards.reduce((s, c) => s + c.stats.views, 0);
  const totalScans = previewEmpty ? 0 : cards.reduce((s, c) => s + c.stats.scans, 0);
  const totalLeads = previewEmpty ? 0 : recentLeads.length;

  const chartData = report.daily.map((d) => ({ label: d.date, value: d.value, secondary: d.secondary }));
  const showEmpty = previewEmpty || (!isDemo && cards.length === 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Workspace Overview"
        title={user ? `Welcome back, ${user.name.split(" ")[0]}` : "Welcome to Business Smart Card"}
        description={
          isDemo
            ? "Monitor card performance, manage enquiries and publish updates across your business profiles."
            : "Create, edit and publish your digital business cards across personal and organization workspaces."
        }
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {isDemo && (
              <div className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2">
                <Switch id="empty-preview" checked={previewEmpty} onCheckedChange={setPreviewEmpty} />
                <Label htmlFor="empty-preview" className="text-xs text-muted-foreground cursor-pointer">
                  Preview Empty State
                </Label>
              </div>
            )}
            <Button asChild>
              <Link href="/dashboard/cards/create">
                <Plus /> Create New Card
              </Link>
            </Button>
          </div>
        }
      />

      {isDemo && <DemoDataNotice />}

      {/* KPI Cards */}
      {isDemo ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Total Cards" value={totalCards} icon={IdCard} index={0} />
          <StatCard label="Published Cards" value={publishedCards} icon={CheckCircle2} index={1} />
          <StatCard label="Total Views" value={totalViews} change={previewEmpty ? undefined : 18.4} icon={Eye} hint="vs last 30d" index={2} />
          <StatCard label="QR Scans" value={totalScans} change={previewEmpty ? undefined : 22.8} icon={QrCode} hint="vs last 30d" index={3} />
          <StatCard label="Total Leads" value={totalLeads} change={previewEmpty ? undefined : 24.0} icon={Inbox} hint="this month" index={4} />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total Cards" value={totalCards} icon={IdCard} index={0} />
          <StatCard label="Published Cards" value={publishedCards} icon={CheckCircle2} index={1} />
          <StatCard label="Total Leads" value={totalLeads} icon={Inbox} index={2} />
          <StatCard label="Draft & Unpublished" value={draftCards} icon={FileEdit} index={3} />
        </div>
      )}

      {showEmpty ? (
        <EmptyState
          icon={IdCard}
          title="Create your first Business Smart Card"
          description="Choose a template, add your contact links and publish your shareable card in under two minutes."
          action={
            <>
              <Button asChild>
                <Link href="/dashboard/cards/create">
                  <Plus /> Create New Card
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/dashboard/templates">Browse Templates</Link>
              </Button>
            </>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            {isDemo ? (
              <SectionCard
                title="Card Performance"
                description="Profile views and unique visitors over the last 30 days (demo data)"
                actions={
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/dashboard/analytics">
                      Full analytics <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                }
              >
                <AreaChart data={chartData} caption="30-day card performance" valueLabel="Views" secondaryLabel="Unique" height={260} />
              </SectionCard>
            ) : (
              <SectionCard
                title="Recent Business Cards"
                description="Cards you own or manage across accessible workspaces"
                actions={
                  <Button variant="ghost" size="sm" asChild>
                    <Link href="/dashboard/cards">
                      View all cards <ArrowUpRight className="size-3.5" />
                    </Link>
                  </Button>
                }
              >
                <div className="divide-y">
                  {cards.slice(0, 5).map((card) => (
                    <div key={card.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{card.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          /{card.slug} · {card.visibility} · Updated {formatRelative(card.updatedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <StatusBadge status={card.status} />
                        <Button size="xs" variant="outline" asChild>
                          <Link href={`/dashboard/cards/${card.id}/edit`}>Edit</Link>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}

            <SectionCard title="Quick Actions" description="Jump straight into your common workflows">
              <div className="grid gap-2.5">
                {[
                  { label: "Create New Card", desc: "Guided 10-step builder", href: "/dashboard/cards/create", icon: Plus },
                  { label: "Browse 16 Templates", desc: "Switch styles anytime", href: "/dashboard/templates", icon: LayoutTemplate },
                  { label: "Generate QR Code", desc: "Download PNG or SVG", href: "/dashboard/qr", icon: QrCode },
                  { label: "Manage Team Cards", desc: "Invite & assign roles", href: "/dashboard/team", icon: Users },
                ].map((q) => {
                  const Icon = q.icon;
                  return (
                    <Link
                      key={q.href}
                      href={q.href}
                      className="flex items-center gap-3 rounded-xl border bg-subtle p-3.5 transition-colors hover:bg-muted"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium">{q.label}</p>
                        <p className="text-xs text-muted-foreground">{q.desc}</p>
                      </div>
                      <ArrowUpRight className="size-4 text-muted-foreground" />
                    </Link>
                  );
                })}
              </div>
            </SectionCard>
          </div>

          <div className={`grid gap-6 ${isDemo ? "lg:grid-cols-2" : "lg:grid-cols-1"}`}>
            <SectionCard
              title="Recent Leads"
              description="Latest enquiries captured from your published cards"
              actions={
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/dashboard/leads">View all</Link>
                </Button>
              }
            >
              {recentLeads.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No enquiries received yet. Publish and share a card to capture incoming leads.
                </p>
              ) : (
                <div className="divide-y">
                  {recentLeads.slice(0, 4).map((lead) => (
                    <Link
                      key={lead.id}
                      href={`/dashboard/leads/${lead.id}`}
                      className="flex items-start justify-between gap-3 py-3 transition-colors first:pt-0 last:pb-0 hover:bg-subtle/40"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{lead.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {lead.company ? `${lead.company} · ` : ""}
                          {lead.message}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{formatRelative(lead.createdAt)}</p>
                      </div>
                      <StatusBadge status={lead.status} />
                    </Link>
                  ))}
                </div>
              )}
            </SectionCard>

            {isDemo && (
              <SectionCard title="Recent Activity" description="Latest workspace & card events">
                <div className="divide-y">
                  {activity.map((item) => (
                    <div key={item.id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="text-sm font-medium">{item.title}</p>
                        <p className="text-xs text-muted-foreground">{item.description}</p>
                      </div>
                      <span className="shrink-0 text-[11px] text-muted-foreground">{formatRelative(item.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}
          </div>
        </>
      )}
    </div>
  );
}
