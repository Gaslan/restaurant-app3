import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Coins,
  CreditCard,
  ExternalLink,
  Globe,
  QrCode,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { CopyQrLinkButton } from "@/components/dashboard/copy-qr-link-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CURRENCY_CATALOG } from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { tr } from "@/lib/i18n/tr";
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

  let restaurant;
  let menus;
  try {
    [restaurant, menus] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.menuService.listMenus(restaurantId, session.user.id),
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  const totalMenusCount = menus.length;
  const activeMenusCount = menus.filter((item) => item.isActive).length;

  const currencyInfo = CURRENCY_CATALOG.find(
    (item) => item.code === restaurant.currency,
  );
  const basePath = `/dashboard/${restaurant.id}`;
  const publicQrPath = `/qr/${restaurant.slug}`;

  const quickActions = [
    {
      title: tr.dashboard.menus,
      description:
        "Menülerinizi, kategorilerinizi ve ürünlerinizi oluşturun ve sıralayın.",
      href: `${basePath}/menus`,
      icon: UtensilsCrossed,
      badgeLabel: `${totalMenusCount} menü`,
    },
    {
      title: tr.dashboard.restaurantInfo,
      description:
        "Logo, renk teması, adres, harita konumu ve çalışma saatlerini düzenleyin.",
      href: `${basePath}/settings`,
      icon: Store,
      badgeLabel: tr.dashboard.readyBadge,
    },
    {
      title: tr.dashboard.qrCode,
      description:
        "Restoranınıza özel QR kodunu PNG veya SVG formatında indirin.",
      href: `${basePath}/qr`,
      icon: QrCode,
      badgeLabel: tr.dashboard.readyBadge,
    },
    {
      title: tr.dashboard.subscription,
      description:
        "Mevcut planınızı, restoran kotanızı ve abonelik durumunuzu inceleyin.",
      href: `${basePath}/subscription`,
      icon: CreditCard,
      badgeLabel: tr.dashboard.readyBadge,
    },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {restaurant.name}
            </h1>
            <Badge variant={restaurant.isActive ? "default" : "secondary"}>
              {restaurant.isActive ? tr.common.active : tr.common.inactive}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {restaurant.description ||
              "Restoranınızın temel yönetim merkezi. Aşağıdaki adımlarla menünüzü yayına hazırlayabilirsiniz."}
          </p>
        </div>

        <Link
          href={publicQrPath}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <span>{tr.dashboard.openQrPreview}</span>
          <ExternalLink className="size-3.5" />
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border border-border ring-0 shadow-none md:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Globe className="size-4" />
              <span>{tr.dashboard.qrLinkCardTitle}</span>
            </div>
            <CardDescription>
              {tr.dashboard.qrLinkCardDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <code className="max-w-full overflow-x-auto rounded-lg border bg-muted/50 px-3 py-2 font-mono text-sm font-medium break-all text-foreground">
              {publicQrPath}
            </code>
            <div className="flex flex-wrap items-center gap-2">
              <CopyQrLinkButton slug={restaurant.slug} />
              <Link
                href={publicQrPath}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "default", size: "sm" }))}
              >
                <span>Aç</span>
                <ArrowUpRight className="size-4" />
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="flex flex-col justify-between border border-border ring-0 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <UtensilsCrossed className="size-4" />
              <span>{tr.dashboard.menusCountLabel}</span>
            </div>
            <CardTitle className="pt-1 text-lg tabular-nums">
              {totalMenusCount} {tr.menu.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              {totalMenusCount > 0 ? (
                <>
                  <span className="font-semibold text-foreground tabular-nums">
                    {activeMenusCount}
                  </span>{" "}
                  aktif menü QR menüde yayında.
                </>
              ) : (
                "Henüz menü oluşturulmadı."
              )}
            </p>
            <Link
              href={`${basePath}/menus`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-full justify-center gap-1.5",
              )}
            >
              <span>{tr.dashboard.manageMenusCta}</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </CardContent>
        </Card>

        <Card className="border border-border ring-0 shadow-none">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Coins className="size-4" />
              <span>{tr.dashboard.currencyLabel}</span>
            </div>
            <CardTitle className="pt-1 text-lg">
              {currencyInfo?.label ?? restaurant.currency}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground">
              Tüm ürün fiyatları{" "}
              <span className="font-semibold text-foreground">
                {currencyInfo?.symbol ?? restaurant.currency}
              </span>{" "}
              para birimi ile biçimlendirilir.
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-foreground">
          Hızlı İşlemler
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <Card className="h-full border border-border ring-0 shadow-none transition-colors group-hover:border-primary/40 group-hover:bg-muted/20">
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                        <Icon className="size-4" />
                      </div>
                      <Badge variant="outline" className="tabular-nums">{action.badgeLabel}</Badge>
                    </div>
                    <CardTitle className="flex items-center gap-1.5 text-base">
                      <span>{action.title}</span>
                      <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </CardTitle>
                    <CardDescription className="leading-relaxed">
                      {action.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-36 rounded-xl md:col-span-2" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
        <Skeleton className="h-36 rounded-xl" />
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
