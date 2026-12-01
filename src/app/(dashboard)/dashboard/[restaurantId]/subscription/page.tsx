import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowUpRight,
  Building2,
  Check,
  CreditCard,
  Plus,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { PLAN_LIMITS, type PlanCode } from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const PLAN_ORDER: readonly PlanCode[] = ["free", "pro", "enterprise"];

async function SubscriptionPageContent({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const [{ restaurantId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let activeRestaurant;
  let restaurants;
  let summary;

  try {
    [activeRestaurant, restaurants, summary] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.restaurantService.getUserRestaurants(session.user.id),
      container.subscriptionService.getSubscriptionSummary(session.user.id),
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  const { subscription, usedRestaurants, remainingRestaurants, canCreateRestaurant } =
    summary;
  const maxRestaurants = Math.max(1, subscription.maxRestaurants);
  const usagePercent = Math.min(
    100,
    Math.round((usedRestaurants / maxRestaurants) * 100),
  );
  const currentPlanName = tr.subscription.planNames[subscription.plan];
  const currentStatusLabel = tr.subscription.statusLabels[subscription.status];
  const basePath = `/dashboard/${activeRestaurant.id}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tr.subscription.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {tr.subscription.description}
          </p>
        </div>

        {canCreateRestaurant ? (
          <Link
            href={`${basePath}/restaurants/new`}
            className={cn(
              buttonVariants({ variant: "default", size: "default" }),
              "w-full gap-2 sm:w-auto",
            )}
          >
            <Plus className="size-4" />
            <span>{tr.subscription.addRestaurantCta}</span>
          </Link>
        ) : null}
      </div>

      <Card className="border border-border ring-0 shadow-none">
        <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-lg">{currentPlanName}</CardTitle>
              <Badge
                variant={
                  subscription.status === "active" ||
                  subscription.status === "trialing"
                    ? "default"
                    : "secondary"
                }
              >
                {currentStatusLabel}
              </Badge>
            </div>
            <CardDescription>
              {tr.subscription.planDescriptions[subscription.plan]}
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            <CreditCard className="size-4 shrink-0 text-foreground" />
            <span>
              {tr.subscription.remainingQuotaLabel}:{" "}
              <strong className="font-semibold text-foreground tabular-nums">
                {remainingRestaurants}
              </strong>
            </span>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-medium text-foreground">
                {tr.subscription.quotaUsageLabel}
              </span>
              <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
                {usedRestaurants} / {subscription.maxRestaurants} Restoran
                Kullanılıyor
              </span>
            </div>

            <div
              role="progressbar"
              aria-label={tr.subscription.quotaUsageLabel}
              aria-valuemin={0}
              aria-valuemax={maxRestaurants}
              aria-valuenow={usedRestaurants}
              className="h-2.5 w-full overflow-hidden rounded-full bg-muted"
            >
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  canCreateRestaurant ? "bg-primary" : "bg-amber-500",
                )}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <Building2 className="size-4 text-muted-foreground" />
                <span>{tr.subscription.ownedRestaurantsTitle}</span>
              </h2>
              <span className="text-xs text-muted-foreground tabular-nums">
                {restaurants.length} kayıt
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {restaurants.map((item) => {
                const isCurrent = item.id === activeRestaurant.id;
                return (
                  <Link
                    key={item.id}
                    href={`/dashboard/${item.id}`}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 transition-colors hover:bg-muted/50",
                      isCurrent
                        ? "border-primary/40 bg-primary/5"
                        : "border-border bg-background",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-medium text-foreground">
                          {item.name}
                        </p>
                        {isCurrent ? (
                          <Badge variant="outline" className="shrink-0 text-[10px]">
                            {tr.subscription.activeRestaurantTag}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="truncate font-mono text-xs text-muted-foreground">
                        /qr/{item.slug}
                      </p>
                    </div>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                );
              })}
            </div>
          </div>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {tr.subscription.comparisonTitle}
          </h2>
          <p className="text-sm text-muted-foreground">
            {tr.subscription.comparisonDescription}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PLAN_ORDER.map((planCode) => {
            const isCurrentPlan = subscription.plan === planCode;
            const limit = PLAN_LIMITS[planCode];
            const features = tr.subscription.planFeatures[planCode];
            const isHighlighted = planCode === "pro";

            let ctaLabel: string = tr.subscription.ctaButtons.current;
            if (!isCurrentPlan) {
              ctaLabel =
                planCode === "pro"
                  ? tr.subscription.ctaButtons.proUpcoming
                  : planCode === "enterprise"
                    ? tr.subscription.ctaButtons.enterpriseUpcoming
                    : tr.subscription.planNames.free;
            }

            return (
              <Card
                key={planCode}
                className={cn(
                  "flex flex-col justify-between border border-border ring-0 shadow-none",
                  isCurrentPlan && "border-primary ring-1 ring-primary/20",
                  !isCurrentPlan && isHighlighted && "border-border",
                )}
              >
                <CardHeader className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                      {planCode === "pro" ? (
                        <Sparkles className="size-4 text-amber-500" />
                      ) : planCode === "enterprise" ? (
                        <ShieldCheck className="size-4 text-primary" />
                      ) : null}
                      <span>{tr.subscription.planNames[planCode]}</span>
                    </CardTitle>

                    {isCurrentPlan ? (
                      <Badge variant="default">
                        {tr.subscription.currentPlanBadge}
                      </Badge>
                    ) : null}
                  </div>

                  <div>
                    <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
                      {limit} Restoran
                    </p>
                    <CardDescription className="mt-1.5 text-xs leading-relaxed">
                      {tr.subscription.planDescriptions[planCode]}
                    </CardDescription>
                  </div>
                </CardHeader>

                <CardContent className="flex-1">
                  <ul className="space-y-2.5 text-sm">
                    {features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-muted-foreground"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>

                <CardFooter className="pt-4">
                  <Button
                    type="button"
                    variant={isCurrentPlan ? "secondary" : "outline"}
                    disabled
                    className="h-auto min-h-10 w-full py-2 text-center whitespace-normal"
                  >
                    {ctaLabel}
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground">
          {tr.subscription.paymentPreparingNote}
        </p>
      </section>
    </div>
  );
}

function SubscriptionPageSkeleton() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-60 w-full rounded-xl" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}

export default function SubscriptionPage(
  props: PageProps<"/dashboard/[restaurantId]/subscription">,
) {
  return (
    <Suspense fallback={<SubscriptionPageSkeleton />}>
      <SubscriptionPageContent params={props.params} />
    </Suspense>
  );
}
