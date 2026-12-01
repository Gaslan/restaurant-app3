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
import {
  LiveOpenStatusBadge,
  RestaurantInfoContent,
} from "@/components/qr/restaurant-info-sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { tr } from "@/lib/i18n/tr";

export async function generateMetadata({
  params,
}: PageProps<"/qr/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicRestaurantWelcomeCached(slug);

  if (!data) {
    return {
      title: tr.qr.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${data.restaurant.name} — ${tr.qr.welcomeTitle}`,
    description:
      data.restaurant.description ||
      `${data.restaurant.name} dijital QR menüsü.`,
  };
}

async function WelcomeContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getPublicRestaurantWelcomeCached(slug);

  if (!data) {
    notFound();
  }

  const { restaurant, menus } = data;

  return (
    <QrBrandProvider branding={restaurant.branding} className="flex flex-col">
      <div
        aria-hidden="true"
        className="h-1.5 w-full"
        style={{ backgroundColor: "var(--brand-accent)" }}
      />

      {restaurant.coverImageUrl ? (
        <div className="relative h-40 w-full overflow-hidden sm:h-52">
          <Image
            src={restaurant.coverImageUrl}
            alt={`${restaurant.name} kapak görseli`}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/15 to-transparent" />
        </div>
      ) : null}

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <header className="flex flex-col items-center text-center">
          <div
            className={
              restaurant.coverImageUrl
                ? "-mt-16 relative z-10 mb-4"
                : "mb-4"
            }
          >
            {restaurant.logoUrl ? (
              <div className="relative size-24 overflow-hidden rounded-2xl border-2 border-white bg-white shadow-md sm:size-28">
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
                className="flex size-24 items-center justify-center rounded-2xl border-2 border-white text-2xl font-bold tracking-tight shadow-md sm:size-28 sm:text-3xl"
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
            <LiveOpenStatusBadge workingHours={restaurant.workingHours} />
          </div>
        </header>

        <section aria-labelledby="menus-heading" className="mt-8 space-y-3.5">
          <h2
            id="menus-heading"
            className="text-base font-semibold tracking-tight sm:text-lg"
          >
            {tr.qr.menusSectionTitle}
          </h2>

          {menus.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center rounded-2xl border px-6 py-10 text-center"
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
                {tr.qr.noActiveMenus}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {menus.map((menu) => (
                <Link
                  key={menu.id}
                  href={`/qr/${restaurant.slug}/${menu.id}`}
                  prefetch={true}
                  className="group relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl border p-4 transition-all hover:shadow-sm focus-visible:ring-2 focus-visible:outline-none sm:p-5"
                  style={{
                    borderColor: "var(--brand-border)",
                    backgroundColor: "var(--brand-surface)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-1.5"
                    style={{ backgroundColor: "var(--brand-accent)" }}
                  />

                  <div className="min-w-0 space-y-1 pl-2">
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
                    className="flex size-9 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5"
                    style={{
                      backgroundColor: "var(--brand-primary)",
                      color: "var(--brand-on-primary)",
                    }}
                  >
                    <ChevronRight className="size-4" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section
          aria-labelledby="info-heading"
          className="mt-10 border-t pt-8"
          style={{ borderColor: "var(--brand-border)" }}
        >
          <h2
            id="info-heading"
            className="mb-5 text-base font-semibold tracking-tight sm:text-lg"
          >
            {tr.qr.infoSectionTitle}
          </h2>
          <RestaurantInfoContent restaurant={restaurant} />
        </section>
      </main>

      <footer
        className="border-t py-5 text-center text-xs"
        style={{
          borderColor: "var(--brand-border)",
          color: "var(--brand-muted-fg)",
        }}
      >
        {tr.qr.poweredBy}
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
      <div className="mt-10 space-y-3">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-56 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function PublicQrWelcomePage(props: PageProps<"/qr/[slug]">) {
  return (
    <Suspense fallback={<WelcomeSkeleton />}>
      <WelcomeContent params={props.params} />
    </Suspense>
  );
}
