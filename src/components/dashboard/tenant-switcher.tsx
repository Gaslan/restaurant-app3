"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, ChevronsUpDown, Plus, Sparkles } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ImageAsset, Restaurant } from "@/core/domain";
import { tr } from "@/lib/i18n/tr";

export interface TenantSwitcherRestaurant {
  id: string;
  name: string;
  slug: string;
  logo: ImageAsset | null;
  branding?: Pick<Restaurant["branding"], "primaryColor">;
}

interface TenantSwitcherProps {
  restaurants: TenantSwitcherRestaurant[];
  activeRestaurantId: string;
  canCreateMore: boolean;
  onNavigate?: () => void;
}

export function getRestaurantMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "R";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

export function RestaurantLogoAvatar({
  restaurant,
  sizeClass = "size-8",
}: {
  restaurant: Pick<TenantSwitcherRestaurant, "name" | "logo" | "branding">;
  sizeClass?: string;
}) {
  if (restaurant.logo?.url) {
    return (
      <span
        className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-md border bg-background ${sizeClass}`}
      >
        <Image
          src={restaurant.logo.url}
          alt={restaurant.name}
          width={32}
          height={32}
          className="size-full object-contain p-0.5"
        />
      </span>
    );
  }

  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-md text-xs font-semibold text-primary-foreground ${sizeClass}`}
      style={{
        backgroundColor: restaurant.branding?.primaryColor || "#18181b",
      }}
    >
      {getRestaurantMonogram(restaurant.name)}
    </span>
  );
}

export function TenantSwitcher({
  restaurants,
  activeRestaurantId,
  canCreateMore,
  onNavigate,
}: TenantSwitcherProps) {
  const router = useRouter();

  if (restaurants.length <= 1) {
    return null;
  }

  const activeRestaurant =
    restaurants.find((item) => item.id === activeRestaurantId) ??
    restaurants[0];

  function handleSelectRestaurant(targetId: string) {
    onNavigate?.();
    if (targetId !== activeRestaurantId) {
      router.push(`/dashboard/${targetId}`);
    }
  }

  function handleBottomAction() {
    onNavigate?.();
    if (canCreateMore) {
      router.push(`/dashboard/${activeRestaurantId}/restaurants/new`);
    } else {
      router.push(`/dashboard/${activeRestaurantId}/subscription`);
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center justify-between gap-2.5 rounded-lg border border-border bg-background px-2.5 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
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
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{tr.dashboard.switchRestaurant}</DropdownMenuLabel>
          <DropdownMenuSeparator />

          {restaurants.map((restaurant) => {
            const isSelected = restaurant.id === activeRestaurantId;
            return (
              <DropdownMenuItem
                key={restaurant.id}
                onClick={() => handleSelectRestaurant(restaurant.id)}
                className="flex items-center justify-between gap-2 py-1.5"
              >
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <RestaurantLogoAvatar
                    restaurant={restaurant}
                    sizeClass="size-7"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {restaurant.name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      /qr/{restaurant.slug}
                    </p>
                  </div>
                </div>
                {isSelected ? (
                  <Check className="size-4 shrink-0 text-primary" />
                ) : null}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleBottomAction}
          className="gap-2 py-1.5 font-medium"
        >
          {canCreateMore ? (
            <>
              <Plus className="size-4 shrink-0 text-primary" />
              <span>{tr.dashboard.newRestaurant}</span>
            </>
          ) : (
            <>
              <Sparkles className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{tr.dashboard.upgradePlan}</span>
            </>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
