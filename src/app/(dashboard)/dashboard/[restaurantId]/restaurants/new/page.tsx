import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard, ShieldAlert } from "lucide-react";
import { OnboardingForm } from "@/components/dashboard/onboarding-form";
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
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

async function NewRestaurantContent({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const [{ restaurantId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let restaurant;
  let summary;
  try {
    [restaurant, summary] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.subscriptionService.getSubscriptionSummary(session.user.id),
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  const basePath = `/dashboard/${restaurant.id}`;
  const planName = tr.subscription.planNames[summary.subscription.plan];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" />
            <span>{tr.newRestaurant.backToDashboard}</span>
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {tr.newRestaurant.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {tr.newRestaurant.description}
          </p>
        </div>

        <Badge variant="outline" className="w-fit shrink-0 px-3 py-1 text-xs tabular-nums">
          {planName}: {summary.usedRestaurants} /{" "}
          {summary.subscription.maxRestaurants} Restoran
        </Badge>
      </div>

      {!summary.canCreateRestaurant ? (
        <Card className="max-w-xl border border-amber-500/40 bg-amber-500/5 ring-0 shadow-none">
          <CardHeader className="space-y-2">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-400">
              <ShieldAlert className="size-5" />
            </div>
            <CardTitle className="text-lg">
              {tr.newRestaurant.quotaExceededTitle}
            </CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              {tr.newRestaurant.quotaExceededDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border bg-background px-4 py-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {tr.subscription.currentPlanTitle}
                </span>
                <span className="font-semibold text-foreground">{planName}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  {tr.subscription.quotaUsageLabel}
                </span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {summary.usedRestaurants} /{" "}
                  {summary.subscription.maxRestaurants}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link
                href={`${basePath}/subscription`}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "gap-2 sm:w-auto",
                )}
              >
                <CreditCard className="size-4" />
                <span>{tr.newRestaurant.goToSubscription}</span>
              </Link>
              <Link
                href={basePath}
                className={cn(
                  buttonVariants({ variant: "outline" }),
                  "sm:w-auto",
                )}
              >
                {tr.newRestaurant.backToDashboard}
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <OnboardingForm mode="additional" cancelHref={basePath} />
      )}
    </div>
  );
}

function NewRestaurantSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-[460px] w-full max-w-xl rounded-xl" />
    </div>
  );
}

export default function NewRestaurantPage(
  props: PageProps<"/dashboard/[restaurantId]/restaurants/new">,
) {
  return (
    <Suspense fallback={<NewRestaurantSkeleton />}>
      <NewRestaurantContent params={props.params} />
    </Suspense>
  );
}
