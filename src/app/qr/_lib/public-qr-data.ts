import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import type {
  PublicMenuPageData,
  PublicRestaurantWelcomeData,
} from "@/application/services/public-qr.service";
import { isLocaleCode, type LocaleCode } from "@/core/domain";
import { container } from "@/infrastructure/container";
import { getPublicQrCacheTag } from "@/lib/cache/public-qr-tags";

function normalizeRequestedLocale(requestedLocale?: string): LocaleCode {
  return isLocaleCode(requestedLocale) ? requestedLocale : "tr";
}

async function fetchCachedRestaurantWelcome(
  slug: string,
  locale: LocaleCode,
): Promise<PublicRestaurantWelcomeData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(getPublicQrCacheTag(slug));

  return container.publicQrService.getPublicRestaurantWelcome(slug, locale);
}

async function fetchCachedMenuDetail(
  slug: string,
  menuId: string,
  locale: LocaleCode,
): Promise<PublicMenuPageData | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(getPublicQrCacheTag(slug));

  return container.publicQrService.getPublicMenuDetail(slug, menuId, locale);
}

export const getPublicRestaurantWelcomeCached = cache(
  (
    slug: string,
    requestedLocale?: string,
  ): Promise<PublicRestaurantWelcomeData | null> =>
    fetchCachedRestaurantWelcome(
      slug,
      normalizeRequestedLocale(requestedLocale),
    ),
);

export const getPublicMenuDetailCached = cache(
  (
    slug: string,
    menuId: string,
    requestedLocale?: string,
  ): Promise<PublicMenuPageData | null> =>
    fetchCachedMenuDetail(
      slug,
      menuId,
      normalizeRequestedLocale(requestedLocale),
    ),
);
