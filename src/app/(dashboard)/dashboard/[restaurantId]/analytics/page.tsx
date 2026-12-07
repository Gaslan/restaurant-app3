import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { analyticsRangeSchema } from "@/application/validators/analytics.schema";
import { AnalyticsDashboard } from "@/components/dashboard/analytics-dashboard";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

interface AnalyticsPageProps {
  params: Promise<{ restaurantId: string }>;
  searchParams: Promise<{ range?: string | string[] }>;
}

async function AnalyticsPageContent({
  params,
  searchParams,
}: AnalyticsPageProps) {
  await connection();

  const [{ restaurantId }, resolvedSearchParams, session] = await Promise.all([
    params,
    searchParams,
    requireSession(),
  ]);

  const rawRange = Array.isArray(resolvedSearchParams.range)
    ? resolvedSearchParams.range[0]
    : resolvedSearchParams.range;
  const range = analyticsRangeSchema.parse(rawRange);

  let report;
  try {
    report = await container.analyticsService.getRestaurantAnalytics(
      restaurantId,
      session.user.id,
      range,
    );
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return <AnalyticsDashboard restaurantId={restaurantId} report={report} />;
}

function AnalyticsPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-10 w-48 rounded-md" />
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="grid grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2 p-4 sm:p-5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="space-y-2 border-l border-border p-4 sm:p-5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="space-y-2 border-t border-border p-4 sm:p-5 lg:border-t-0 lg:border-l">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3.5 w-28" />
          </div>
          <div className="space-y-2 border-t border-l border-border p-4 sm:p-5 lg:border-t-0">
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        </div>
      </div>

      <Skeleton className="h-68 rounded-lg" />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-64 rounded-lg lg:col-span-7" />
        <Skeleton className="h-64 rounded-lg lg:col-span-5" />
      </div>
    </div>
  );
}

export default function RestaurantAnalyticsPage(props: AnalyticsPageProps) {
  return (
    <Suspense fallback={<AnalyticsPageSkeleton />}>
      <AnalyticsPageContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}
