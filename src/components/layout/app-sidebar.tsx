"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LuChevronsUpDown as ChevronsUpDown, LuCreditCard as CreditCard, LuLogOut as LogOut, LuPlus as Plus, LuSettings as Settings, LuUser as UserIcon } from "react-icons/lu";

import { Logo, LogoMark } from "@/components/shared/logo";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";
import { adminNav, dashboardNav, filterAdminNavByRole, filterNavByRole, isNavItemActive } from "@/config/navigation";
import { initials } from "@/lib/format";
import { services } from "@/services";
import type { TeamRole, User, UserRole } from "@/types";

export function AppSidebar({
  variant,
  teamRole = "owner",
  platformRole,
  user,
  homeHref,
  primaryAction,
  footerCard,
  label = "Main navigation",
}: {
  variant: "dashboard" | "admin";
  teamRole?: TeamRole;
  platformRole?: UserRole;
  user: Pick<User, "name" | "email" | "avatarUrl">;
  homeHref: string;
  primaryAction?: { label: string; href: string };
  footerCard?: React.ReactNode;
  label?: string;
}) {
  const groups =
    variant === "admin"
      ? platformRole
        ? filterAdminNavByRole(adminNav, platformRole)
        : adminNav
      : filterNavByRole(dashboardNav, teamRole);
  const pathname = usePathname();
  const router = useRouter();
  const { setOpenMobile, isMobile, state } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;

  async function handleSignOut() {
    await services.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <Sidebar collapsible="icon" aria-label={label}>
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3">
        {collapsed ? (
          <Link href={homeHref} aria-label="Home" className="mx-auto">
            <LogoMark />
          </Link>
        ) : (
          <Logo href={homeHref} />
        )}
      </SidebarHeader>

      <SidebarContent className="gap-0 py-2">
        {primaryAction && (
          <SidebarGroup className="pb-1">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  tooltip={primaryAction.label}
                  className="h-9 justify-center bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
                >
                  <Link href={primaryAction.href} onClick={() => setOpenMobile(false)}>
                    <Plus />
                    <span>{primaryAction.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="type-overline text-[10px] text-muted-foreground/80">{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = isNavItemActive(item, pathname);
                  const Icon = item.icon;
                  return (
                    <SidebarMenuItem key={item.href} className="relative">
                      {active && !collapsed && (
                        <span className="absolute top-1.5 bottom-1.5 -left-2 w-0.5 rounded-full bg-primary" aria-hidden />
                      )}
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.title}
                        className="data-[active=true]:bg-sidebar-accent data-[active=true]:font-medium data-[active=true]:text-sidebar-accent-foreground [&[data-active=true]>svg]:text-primary"
                      >
                        <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                          {Icon && <Icon />}
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                      {item.badge && <SidebarMenuBadge className="bg-primary/10 text-primary">{item.badge}</SidebarMenuBadge>}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        {!collapsed && footerCard}
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton size="lg" className="data-[state=open]:bg-sidebar-accent" tooltip={user.name}>
                  <Avatar className="size-8 rounded-lg">
                    {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
                    <AvatarFallback className="rounded-lg">{initials(user.name)}</AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium">{user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{user.email}</span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4" />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent side={isMobile ? "bottom" : "right"} align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <p className="text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings">
                    <UserIcon /> Profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/billing">
                    <CreditCard /> Subscription
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/settings">
                    <Settings /> Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void handleSignOut()}>
                  <LogOut /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
