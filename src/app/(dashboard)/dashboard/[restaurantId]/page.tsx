import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Globe,
  Plus,
  QrCode,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { CopyQrLinkButton } from "@/components/dashboard/overview/copy-qr-link-button";
import { SetupChecklistCard } from "@/components/dashboard/overview/setup-checklist-card";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { cn } from "@/lib/utils";

async function DashboardOverviewContent({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const [{ restaurantId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let overview;
  try {
    overview = await container.dashboardService.getRestaurantOverview(
      restaurantId,
      session.user.id,
    );
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  const { restaurant, stats, setup, quota, menus } = overview;
  const basePath = `/dashboard/${restaurant.id}`;
  const publicQrPath = `/qr/${restaurant.slug}`;
  const baseAppUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  const publicQrUrl = `${baseAppUrl}${publicQrPath}`;
  const previewMenus = menus.slice(0, 5);

  return (
    <div className="space-y-6">
      <PageHeader
        title={restaurant.name}
        description={
          restaurant.description ||
          "Restoranınızın menü özetini, kurulum adımlarını ve canlı QR bağlantısını buradan takip edin."
        }
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            {restaurant.isActive ? (
              <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-emerald-500"
                />
                <span>Yayında</span>
              </Badge>
            ) : (
              <Badge variant="secondary">Taslak</Badge>
            )}
            <Badge variant="outline" className="font-mono">
              {restaurant.currency}
            </Badge>
          </div>
        }
        actions={
          <>
            <Link
              href={publicQrPath}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shadow-none",
              )}
            >
              <span>QR Menüyü Aç</span>
              <ExternalLink className="size-3.5" />
            </Link>
            <Link
              href={`${basePath}/menus`}
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "shadow-none",
              )}
            >
              <span>Menüleri Yönet</span>
              <ArrowRight className="size-3.5" />
            </Link>
          </>
        }
      />

      <section
        aria-label="Restoran Özet İstatistikleri"
        className="overflow-hidden rounded-lg border border-border bg-card"
      >
        <div className="grid grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1 p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">Menüler</p>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {stats.totalMenuCount}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {stats.activeMenuCount} aktif
            </p>
          </div>

          <div className="space-y-1 border-l border-border p-4 sm:p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Kategoriler
            </p>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {stats.totalCategoryCount}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {stats.activeCategoryCount} aktif
            </p>
          </div>

          <div className="space-y-1 border-t border-border p-4 sm:p-5 lg:border-t-0 lg:border-l">
            <p className="text-xs font-medium text-muted-foreground">Ürünler</p>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              {stats.totalProductCount}
            </p>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs tabular-nums">
              <span className="text-muted-foreground">
                {stats.activeProductCount} aktif
              </span>
              {stats.soldOutProductCount > 0 ? (
                <span className="font-medium text-amber-600 dark:text-amber-400">
                  {stats.soldOutProductCount} tükendi
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-1 border-t border-l border-border p-4 sm:p-5 lg:border-t-0">
            <p className="text-xs font-medium text-muted-foreground">
              Kurulum Durumu
            </p>
            <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
              %{setup.completionPercent}
            </p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {setup.completedSteps} / {setup.totalSteps} adım tamamlandı
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SetupChecklistCard
            restaurantId={restaurant.id}
            steps={setup.steps}
            completedSteps={setup.completedSteps}
            totalSteps={setup.totalSteps}
            completionPercent={setup.completionPercent}
          />
        </div>

        <aside className="space-y-6 lg:col-span-1">
          <section
            aria-label="Canlı QR Menü Bağlantısı"
            className="space-y-3 rounded-lg border border-border bg-card p-5"
          >
            <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
              <Globe className="size-4 text-muted-foreground" />
              <h2>Canlı QR Bağlantısı</h2>
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              Müşterileriniz dijital menünüze doğrudan bu adres üzerinden
              ulaşır.
            </p>

            <div className="min-w-0 rounded-md border border-border bg-muted/40 px-3 py-2">
              <p
                title={publicQrPath}
                className="truncate font-mono text-xs text-foreground"
              >
                {publicQrPath}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <CopyQrLinkButton url={publicQrUrl} />
              <Link
                href={`${basePath}/qr`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "shadow-none",
                )}
              >
                <span>QR Kod Merkezi</span>
                <ChevronRight className="size-3.5" />
              </Link>
            </div>
          </section>

          <section
            aria-label="Hızlı İşlemler ve Plan Özeti"
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            <div className="border-b border-border px-5 py-3.5">
              <h2 className="text-sm font-semibold tracking-tight text-foreground">
                Hızlı İşlemler
              </h2>
            </div>

            <div className="divide-y divide-border">
              <Link
                href={`${basePath}/settings`}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <span className="flex min-w-0 items-center gap-2.5 text-foreground">
                  <Store className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">
                    Restoran Bilgileri &amp; Harita
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>

              <Link
                href={`${basePath}/menus`}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <span className="flex min-w-0 items-center gap-2.5 text-foreground">
                  <UtensilsCrossed className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">
                    Menü ve Kategoriler
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>

              <Link
                href={`${basePath}/qr`}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <span className="flex min-w-0 items-center gap-2.5 text-foreground">
                  <QrCode className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">
                    QR Kod İndir (PNG / SVG)
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>

              <Link
                href={`${basePath}/subscription`}
                className="flex items-center justify-between gap-3 px-5 py-3 text-sm transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
              >
                <span className="flex min-w-0 items-center gap-2.5 text-foreground">
                  <CreditCard className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate font-medium">Abonelik Kotası</span>
                </span>
                <Badge
                  variant="outline"
                  className="shrink-0 font-normal text-muted-foreground tabular-nums"
                >
                  {quota.usedRestaurants} / {quota.maxRestaurants} restoran
                </Badge>
              </Link>
            </div>
          </section>
        </aside>
      </div>

      <section aria-label="Menüleriniz" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Menüleriniz
          </h2>
          <Link
            href={`${basePath}/menus`}
            className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <span>Tümünü Gör</span>
            <ChevronRight className="size-3.5" />
          </Link>
        </div>

        {previewMenus.length === 0 ? (
          <EmptyState
            icon={<UtensilsCrossed className="size-5" />}
            title="Henüz menü oluşturmadınız"
            description="Müşterilerinize dijital QR menü sunmak için ilk menünüzü oluşturun; ardından kategori ve ürünlerinizi ekleyin."
            action={
              <Link
                href={`${basePath}/menus`}
                className={cn(
                  buttonVariants({ variant: "default", size: "sm" }),
                  "shadow-none",
                )}
              >
                <Plus className="size-3.5" />
                <span>İlk Menünü Oluştur</span>
              </Link>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-border bg-card">
            <ul className="divide-y divide-border">
              {previewMenus.map((menu) => (
                <li
                  key={menu.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        menu.isActive
                          ? "bg-emerald-500"
                          : "bg-muted-foreground/40",
                      )}
                    />
                    <span className="truncate text-sm font-medium text-foreground">
                      {menu.name}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-4">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {menu.categoryCount} kategori, {menu.productCount} ürün
                    </span>
                    <Link
                      href={`${basePath}/menus/${menu.id}`}
                      className={cn(
                        buttonVariants({ variant: "outline", size: "xs" }),
                        "shadow-none",
                      )}
                    >
                      <span>Yönet</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-32 rounded-md" />
          <Skeleton className="h-10 w-32 rounded-md" />
        </div>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2 p-4 sm:p-5">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-3.5 w-14" />
          </div>
          <div className="space-y-2 border-l border-border p-4 sm:p-5">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-3.5 w-14" />
          </div>
          <div className="space-y-2 border-t border-border p-4 sm:p-5 lg:border-t-0 lg:border-l">
            <Skeleton className="h-3.5 w-16" />
            <Skeleton className="h-8 w-12" />
            <Skeleton className="h-3.5 w-20" />
          </div>
          <div className="space-y-2 border-t border-l border-border p-4 sm:p-5 lg:border-t-0">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Skeleton className="h-80 rounded-lg lg:col-span-2" />
        <div className="space-y-6 lg:col-span-1">
          <Skeleton className="h-40 rounded-lg" />
          <Skeleton className="h-52 rounded-lg" />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-20" />
        </div>
        <Skeleton className="h-40 rounded-lg" />
      </div>
    </div>
  );
}

export default function DashboardRestaurantOverviewPage(
  props: PageProps<"/dashboard/[restaurantId]">,
) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <DashboardOverviewContent params={props.params} />
    </Suspense>
  );
}
