import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, UtensilsCrossed } from "lucide-react";
import { getPublicRestaurantWelcomeCached } from "@/app/qr/_lib/public-qr-data";
import {
  getRestaurantInitials,
  QrBrandProvider,
} from "@/components/qr/qr-brand-provider";
import { QrLanguageSwitcher } from "@/components/qr/qr-language-switcher";
import { QrPageViewTracker } from "@/components/qr/qr-page-view-tracker";
import { LiveOpenStatusBadge } from "@/components/qr/restaurant-info-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { buildQrHref, getQrDictionary } from "@/lib/i18n/qr-locales";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

function resolveLangParam(
  rawLang: string | string[] | undefined,
): string | undefined {
  return Array.isArray(rawLang) ? rawLang[0] : rawLang;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/qr/[slug]">): Promise<Metadata> {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const data = await getPublicRestaurantWelcomeCached(
    slug,
    resolveLangParam(resolvedSearchParams.lang),
  );

  if (!data) {
    return {
      title: tr.qr.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  const dict = getQrDictionary(data.restaurant.activeLocale);

  return {
    title: `${data.restaurant.name} — ${dict.welcomeTitle}`,
    description:
      data.restaurant.description ||
      `${data.restaurant.name} — ${dict.welcomeTitle}`,
  };
}

async function WelcomeContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const data = await getPublicRestaurantWelcomeCached(
    slug,
    resolveLangParam(resolvedSearchParams.lang),
  );

  if (!data) {
    notFound();
  }

  const { restaurant, menus } = data;
  const dict = getQrDictionary(restaurant.activeLocale);
  const hasCoverImage = Boolean(restaurant.coverImageUrl);
  const hasFullscreenCover =
    hasCoverImage && restaurant.branding.coverImageDisplayMode === "fullscreen";
  const hasTopCover = hasCoverImage && !hasFullscreenCover;

  return (
    <QrBrandProvider
      branding={restaurant.branding}
      dir={restaurant.dir}
      lang={restaurant.activeLocale}
      isFullscreenPhoto={hasFullscreenCover}
      className={
        hasFullscreenCover ? "relative isolate flex flex-col" : "flex flex-col"
      }
    >
      <QrPageViewTracker slug={restaurant.slug} type="welcome" />

      {hasFullscreenCover && restaurant.coverImageUrl ? (
        <div
          aria-hidden="true"
          className="fixed inset-0 -z-10 overflow-hidden"
          style={{ backgroundColor: "var(--brand-bg)" }}
        >
          <Image
            src={restaurant.coverImageUrl}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div
            className="absolute inset-0"
            style={{ backgroundColor: "rgba(12, 12, 14, 0.56)" }}
          />
        </div>
      ) : null}

      {hasTopCover && restaurant.coverImageUrl ? (
        <div className="relative h-44 w-full overflow-hidden border-b border-border sm:h-56">
          <Image
            src={restaurant.coverImageUrl}
            alt={restaurant.name}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          {restaurant.enabledLocales.length > 1 ? (
            <div className="absolute top-3 end-3 z-10">
              <QrLanguageSwitcher
                activeLocale={restaurant.activeLocale}
                enabledLocales={restaurant.enabledLocales}
                dir={restaurant.dir}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {!hasTopCover && restaurant.enabledLocales.length > 1 ? (
          <div className="mb-4 flex justify-end">
            <QrLanguageSwitcher
              activeLocale={restaurant.activeLocale}
              enabledLocales={restaurant.enabledLocales}
              dir={restaurant.dir}
            />
          </div>
        ) : null}

        <header className="flex flex-col items-center text-center">
          <div className={hasTopCover ? "-mt-16 relative z-10 mb-4" : "mb-4"}>
            {restaurant.logoUrl ? (
              <div className="relative size-24 overflow-hidden rounded-2xl border-2 border-border bg-card sm:size-28">
                <Image
                  src={restaurant.logoUrl}
                  alt={restaurant.name}
                  fill
                  priority
                  sizes="112px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div
                className="flex size-24 items-center justify-center rounded-2xl border-2 border-border text-2xl font-bold tracking-tight sm:size-28 sm:text-3xl"
                style={{
                  backgroundColor: "var(--brand-primary)",
                  color: "var(--brand-on-primary)",
                }}
              >
                {getRestaurantInitials(restaurant.name)}
              </div>
            )}
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {restaurant.name}
          </h1>

          {restaurant.description ? (
            <p
              className="mt-2 max-w-lg text-sm leading-relaxed sm:text-base"
              style={{ color: "var(--brand-muted-fg)" }}
            >
              {restaurant.description}
            </p>
          ) : null}

          <div className="mt-3.5">
            <LiveOpenStatusBadge
              workingHours={restaurant.workingHours}
              locale={restaurant.activeLocale}
              className={
                hasFullscreenCover ? "bg-card/90 backdrop-blur-xs" : undefined
              }
            />
          </div>
        </header>

        <section aria-labelledby="menus-heading" className="mt-8 space-y-3.5">
          <h2
            id="menus-heading"
            className="text-base font-semibold tracking-tight sm:text-lg"
          >
            {dict.menusSectionTitle}
          </h2>

          {menus.length === 0 ? (
            <div
              className={cn(
                "flex flex-col items-center justify-center rounded-2xl border px-6 py-10 text-center",
                hasFullscreenCover && "backdrop-blur-md",
              )}
              style={{
                borderColor: "var(--brand-border)",
                backgroundColor: "var(--brand-surface)",
              }}
            >
              <div
                className="mb-3 flex size-11 items-center justify-center rounded-full"
                style={{ backgroundColor: "var(--brand-surface-subtle)" }}
              >
                <UtensilsCrossed className="size-5 opacity-60" />
              </div>
              <p
                className="text-sm font-medium"
                style={{ color: "var(--brand-muted-fg)" }}
              >
                {dict.noActiveMenus}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {menus.map((menu) => (
                <Link
                  key={menu.id}
                  href={buildQrHref(
                    `/qr/${restaurant.slug}/${menu.id}`,
                    restaurant.activeLocale,
                  )}
                  prefetch={true}
                  className={cn(
                    "group flex items-center justify-between gap-4 rounded-2xl border p-4 transition-colors focus-visible:ring-2 focus-visible:outline-none sm:p-5",
                    hasFullscreenCover && "backdrop-blur-md",
                  )}
                  style={{
                    borderColor: "var(--brand-border)",
                    backgroundColor: "var(--brand-surface)",
                  }}
                >
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-semibold tracking-tight sm:text-lg">
                      {menu.name}
                    </h3>
                    {menu.description ? (
                      <p
                        className="line-clamp-2 text-xs leading-relaxed sm:text-sm"
                        style={{ color: "var(--brand-muted-fg)" }}
                      >
                        {menu.description}
                      </p>
                    ) : null}
                  </div>

                  <div
                    className="flex size-9 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                    style={{
                      backgroundColor: "var(--brand-primary)",
                      color: "var(--brand-on-primary)",
                    }}
                  >
                    <ChevronRight className="size-4 rtl:rotate-180" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer
        className="border-t py-5 text-center text-xs"
        style={{
          borderColor: "var(--brand-border)",
          color: "var(--brand-muted-fg)",
        }}
      >
        {dict.poweredBy}
      </footer>
    </QrBrandProvider>
  );
}

function WelcomeSkeleton() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <div className="flex flex-col items-center space-y-3">
        <Skeleton className="size-24 rounded-2xl sm:size-28" />
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <div className="mt-10 space-y-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-20 w-full rounded-2xl" />
        <Skeleton className="h-20 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export default function PublicQrWelcomePage(props: PageProps<"/qr/[slug]">) {
  return (
    <Suspense fallback={<WelcomeSkeleton />}>
      <WelcomeContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}
