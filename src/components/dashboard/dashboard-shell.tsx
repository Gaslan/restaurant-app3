"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  ChevronsUpDown,
  CreditCard,
  ExternalLink,
  Languages,
  LayoutDashboard,
  Loader2,
  LogOut,
  Percent,
  QrCode,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardBreadcrumb } from "@/components/dashboard/dashboard-breadcrumb";
import {
  RestaurantLogoAvatar,
  TenantSwitcher,
} from "@/components/dashboard/tenant-switcher";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CurrencyCode, ImageAsset, Restaurant } from "@/core/domain";
import { authClient } from "@/infrastructure/auth/auth-client";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

export interface DashboardShellUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
}

export interface DashboardShellRestaurant {
  id: string;
  name: string;
  slug: string;
  currency?: CurrencyCode;
  logo: ImageAsset | null;
  branding?: Pick<Restaurant["branding"], "primaryColor">;
}

interface DashboardShellProps {
  user: DashboardShellUser;
  activeRestaurant: DashboardShellRestaurant;
  restaurants: DashboardShellRestaurant[];
  canCreateMore: boolean;
  children: ReactNode;
}

function getUserInitials(name: string, email: string): string {
  const source = name.trim() || email.trim();
  if (!source) return "K";
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function DashboardShellInner({
  user,
  activeRestaurant,
  restaurants,
  canCreateMore,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const basePath = `/dashboard/${activeRestaurant.id}`;
  const publicQrPath = `/qr/${activeRestaurant.slug}`;
  const userDisplayName = user.name || "Kullanıcı";
  const userInitials = getUserInitials(user.name, user.email);

  const managementNavItems = [
    {
      label: tr.dashboard.overview,
      href: basePath,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: tr.dashboard.analytics,
      href: `${basePath}/analytics`,
      icon: BarChart3,
      exact: false,
    },
    {
      label: tr.dashboard.menus,
      href: `${basePath}/menus`,
      icon: UtensilsCrossed,
      exact: false,
    },
    {
      label: tr.dashboard.translations,
      href: `${basePath}/translations`,
      icon: Languages,
      exact: false,
    },
    {
      label: tr.dashboard.bulkPricing,
      href: `${basePath}/pricing`,
      icon: Percent,
      exact: false,
    },
    {
      label: tr.dashboard.restaurantInfo,
      href: `${basePath}/settings`,
      icon: Store,
      exact: false,
    },
    {
      label: tr.dashboard.qrCode,
      href: `${basePath}/qr`,
      icon: QrCode,
      exact: false,
    },
  ] as const;

  const accountSubscriptionHref = `${basePath}/subscription`;
  const isSubscriptionActive =
    pathname === accountSubscriptionHref ||
    pathname.startsWith(`${accountSubscriptionHref}/`);

  function handleNavClick() {
    if (isMobile) {
      setOpenMobile(false);
    }
  }

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);

    try {
      const result = await authClient.signOut();
      if (result?.error) {
        toast.error(tr.auth.signOutError);
        setIsSigningOut(false);
        return;
      }

      toast.success(tr.auth.signOutSuccess);
      router.push("/login");
      router.refresh();
    } catch {
      toast.error(tr.auth.signOutError);
      setIsSigningOut(false);
    }
  }

  return (
    <>
      <Sidebar variant="inset" collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              {restaurants.length > 1 ? (
                <TenantSwitcher
                  restaurants={restaurants}
                  activeRestaurantId={activeRestaurant.id}
                  canCreateMore={canCreateMore}
                />
              ) : (
                <div className="flex h-12 w-full items-center gap-2.5 overflow-hidden rounded-md px-2 text-left group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0">
                  <RestaurantLogoAvatar
                    restaurant={activeRestaurant}
                    sizeClass="size-8"
                  />
                  <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold text-sidebar-foreground">
                      {activeRestaurant.name}
                    </span>
                    <span className="truncate font-mono text-xs text-muted-foreground">
                      /qr/{activeRestaurant.slug}
                    </span>
                  </div>
                </div>
              )}
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Yönetim</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {managementNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.exact
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isActive}
                        tooltip={item.label}
                        className="h-11 md:h-10"
                        render={<Link href={item.href} onClick={handleNavClick} />}
                      >
                        <Icon className="size-4" />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>Hesap &amp; Kısa Yollar</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={isSubscriptionActive}
                    tooltip={tr.dashboard.subscription}
                    className="h-11 md:h-10"
                    render={
                      <Link
                        href={accountSubscriptionHref}
                        onClick={handleNavClick}
                      />
                    }
                  >
                    <CreditCard className="size-4" />
                    <span>{tr.dashboard.subscription}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>

                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip="Canlı QR Menüyü Gör"
                    className="h-11 md:h-10"
                    render={
                      <Link
                        href={publicQrPath}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleNavClick}
                      />
                    }
                  >
                    <ExternalLink className="size-4" />
                    <span>Canlı QR Menüyü Gör</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <SidebarMenuButton
                      size="lg"
                      tooltip={userDisplayName}
                      className="data-popup-open:bg-sidebar-accent data-popup-open:text-sidebar-accent-foreground"
                    />
                  }
                >
                  <Avatar className="size-8 rounded-lg">
                    <AvatarImage
                      src={user.image ?? undefined}
                      alt={userDisplayName}
                      className="rounded-lg"
                    />
                    <AvatarFallback className="rounded-lg bg-muted text-xs font-medium text-foreground">
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid flex-1 text-left text-sm leading-tight">
                    <span className="truncate font-medium text-sidebar-foreground">
                      {userDisplayName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 shrink-0 text-muted-foreground" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side={isMobile ? "bottom" : "right"}
                  align="end"
                  sideOffset={4}
                  className="w-56 rounded-lg border border-border ring-0 shadow-none"
                >
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="p-0 font-normal">
                      <div className="flex items-center gap-2.5 px-2 py-1.5 text-left text-sm">
                        <Avatar className="size-8 rounded-lg">
                          <AvatarImage
                            src={user.image ?? undefined}
                            alt={userDisplayName}
                            className="rounded-lg"
                          />
                          <AvatarFallback className="rounded-lg bg-muted text-xs font-medium text-foreground">
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="grid flex-1 text-left text-sm leading-tight">
                          <span className="truncate font-medium text-foreground">
                            {userDisplayName}
                          </span>
                          <span className="truncate text-xs text-muted-foreground">
                            {user.email}
                          </span>
                        </div>
                      </div>
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    variant="destructive"
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                    className="gap-2"
                  >
                    {isSigningOut ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <LogOut className="size-4" />
                    )}
                    <span>
                      {isSigningOut ? tr.auth.signingOut : tr.auth.signOut}
                    </span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-h-0 min-w-0 overflow-hidden md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border md:peer-data-[variant=inset]:shadow-none">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-vertical:h-4 data-vertical:self-center"
            />
            <DashboardBreadcrumb
              restaurantId={activeRestaurant.id}
              restaurantName={activeRestaurant.name}
            />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href={publicQrPath}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="QR Menüyü Aç"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shadow-none",
              )}
            >
              <ExternalLink className="size-3.5" />
              <span className="hidden sm:inline">QR Menüyü Aç</span>
            </Link>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </div>
      </SidebarInset>
    </>
  );
}

export function DashboardShell(props: DashboardShellProps) {
  return (
    <TooltipProvider>
      <SidebarProvider className="h-svh overflow-hidden">
        <DashboardShellInner {...props} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
