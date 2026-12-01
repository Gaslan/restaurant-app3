import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import type {
  PublicMenuPageData,
  PublicRestaurantWelcomeData,
} from "@/application/services/public-qr.service";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";

async function fetchCachedRestaurantWelcome(
  slug: string,
): Promise<PublicRestaurantWelcomeData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(getPublicQrCacheTag(slug));

  return container.publicQrService.getPublicRestaurantWelcome(slug);
}

async function fetchCachedMenuDetail(
  slug: string,
  menuId: string,
): Promise<PublicMenuPageData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(getPublicQrCacheTag(slug));

  return container.publicQrService.getPublicMenuDetail(slug, menuId);
}

export const getPublicRestaurantWelcomeCached = cache(
  (slug: string): Promise<PublicRestaurantWelcomeData | null> =>
    fetchCachedRestaurantWelcome(slug),
);

export const getPublicMenuDetailCached = cache(
  (slug: string, menuId: string): Promise<PublicMenuPageData | null> =>
    fetchCachedMenuDetail(slug, menuId),
);
