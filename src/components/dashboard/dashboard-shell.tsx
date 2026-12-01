"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CreditCard,
  LayoutDashboard,
  Menu,
  QrCode,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import {
  RestaurantLogoAvatar,
  TenantSwitcher,
} from "@/components/dashboard/tenant-switcher";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import type { CurrencyCode, ImageAsset, Restaurant } from "@/core/domain";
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

interface SidebarBodyProps {
  user: DashboardShellUser;
  activeRestaurant: DashboardShellRestaurant;
  restaurants: DashboardShellRestaurant[];
  canCreateMore: boolean;
  pathname: string;
  onNavigate?: () => void;
}

function SidebarBody({
  user,
  activeRestaurant,
  restaurants,
  canCreateMore,
  pathname,
  onNavigate,
}: SidebarBodyProps) {
  const basePath = `/dashboard/${activeRestaurant.id}`;

  const navItems = [
    {
      label: tr.dashboard.overview,
      href: basePath,
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: tr.dashboard.menus,
      href: `${basePath}/menus`,
      icon: UtensilsCrossed,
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
    {
      label: tr.dashboard.subscription,
      href: `${basePath}/subscription`,
      icon: CreditCard,
      exact: false,
    },
  ] as const;

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <UtensilsCrossed className="size-4" />
        </span>
        <span className="text-base font-semibold tracking-tight text-foreground">
          {tr.common.appName}
        </span>
      </div>

      <div className="px-3 pt-4 pb-2">
        {restaurants.length > 1 ? (
          <TenantSwitcher
            restaurants={restaurants}
            activeRestaurantId={activeRestaurant.id}
            canCreateMore={canCreateMore}
            onNavigate={onNavigate}
          />
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg border bg-muted/40 px-2.5 py-2">
            <RestaurantLogoAvatar restaurant={activeRestaurant} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {activeRestaurant.name}
              </p>
              <p className="truncate font-mono text-xs text-muted-foreground">
                /qr/{activeRestaurant.slug}
              </p>
            </div>
          </div>
        )}
      </div>

      <nav
        aria-label="Panel Navigasyonu"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <Separator />

      <div className="space-y-3 p-3">
        <div className="flex items-center gap-2.5 px-1">
          {user.image ? (
            <Image
              src={user.image}
              alt={user.name || user.email}
              width={32}
              height={32}
              className="size-8 shrink-0 rounded-full object-cover ring-1 ring-border"
            />
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {getUserInitials(user.name, user.email)}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {user.name || "Kullanıcı"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>

        <SignOutButton
          variant="outline"
          size="sm"
          className="w-full justify-center"
        />
      </div>
    </div>
  );
}

export function DashboardShell({
  user,
  activeRestaurant,
  restaurants,
  canCreateMore,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh overflow-x-clip bg-muted/30">
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-sidebar-border lg:bg-sidebar">
        <SidebarBody
          user={user}
          activeRestaurant={activeRestaurant}
          restaurants={restaurants}
          canCreateMore={canCreateMore}
          pathname={pathname}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 border-b bg-background/95 px-4 backdrop-blur lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Menüyü aç"
              onClick={() => setMobileMenuOpen(true)}
              className="shrink-0"
            >
              <Menu className="size-4" />
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">
                {activeRestaurant.name}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {tr.dashboard.title}
              </p>
            </div>
          </div>

          <SignOutButton variant="ghost" size="sm" className="shrink-0" />
        </header>

        <Drawer
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
          swipeDirection="left"
        >
          <DrawerContent className="w-72 max-w-[85vw] p-0">
            <DrawerHeader className="sr-only">
              <DrawerTitle>{tr.dashboard.title}</DrawerTitle>
            </DrawerHeader>
            <div className="relative flex h-full flex-col">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Menüyü kapat"
                onClick={() => setMobileMenuOpen(false)}
                className="absolute top-3.5 right-3 z-10"
              >
                <X className="size-4" />
              </Button>
              <SidebarBody
                user={user}
                activeRestaurant={activeRestaurant}
                restaurants={restaurants}
                canCreateMore={canCreateMore}
                pathname={pathname}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>
          </DrawerContent>
        </Drawer>

        <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
