"use client";

import { useEffect, useRef, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, QrCode, RefreshCw, UtensilsCrossed } from "lucide-react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  AnalyticsRange,
  DailyViewPoint,
  HourlyViewPoint,
  RestaurantAnalyticsReport,
} from "@/core/domain";
import { formatPrice } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

interface AnalyticsDashboardProps {
  restaurantId: string;
  report: RestaurantAnalyticsReport;
}

const numberFormatter = new Intl.NumberFormat("tr-TR");

function formatCount(value: number): string {
  return numberFormatter.format(value);
}

function shouldShowDailyAxisLabel(
  index: number,
  total: number,
  range: AnalyticsRange,
): boolean {
  if (range === "7d") {
    return true;
  }
  if (index === 0 || index === total - 1) {
    return true;
  }
  return index % 5 === 0 && total - 1 - index >= 3;
}

function getBarHeightPercent(value: number, maxValue: number): number {
  if (value <= 0 || maxValue <= 0) {
    return 0;
  }
  return Math.max(4, Math.round((value / maxValue) * 100));
}

function DeltaBadge({ deltaPercent }: { deltaPercent: number | null }) {
  if (deltaPercent === null) {
    return (
      <span className="text-xs text-muted-foreground">
        {tr.analytics.previousPeriodNone}
      </span>
    );
  }

  const isPositive = deltaPercent > 0;
  const formatted = `${isPositive ? "+" : ""}${deltaPercent}%`;

  if (isPositive) {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 tabular-nums dark:text-emerald-400"
      >
        {formatted}
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="border-border bg-muted/60 text-muted-foreground tabular-nums"
    >
      {formatted}
    </Badge>
  );
}

function DailyTrendChart({
  series,
  range,
}: {
  series: DailyViewPoint[];
  range: AnalyticsRange;
}) {
  let maxViews = 0;
  for (const point of series) {
    if (point.totalViews > maxViews) {
      maxViews = point.totalViews;
    }
  }

  return (
    <section
      aria-label={tr.analytics.dailyTrendTitle}
      className="rounded-lg border border-border bg-card p-5"
    >
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {tr.analytics.dailyTrendTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {tr.analytics.dailyTrendSubtitle}
          </p>
        </div>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {range === "30d" ? tr.analytics.range30d : tr.analytics.range7d}
        </span>
      </div>

      <div className="flex h-52 flex-col justify-end">
        <div className="flex h-44 items-end gap-1 sm:gap-1.5">
          {series.map((point) => {
            const heightPercent = getBarHeightPercent(
              point.totalViews,
              maxViews,
            );

            return (
              <Tooltip key={point.date}>
                <TooltipTrigger
                  type="button"
                  aria-label={`${point.label}: ${formatCount(point.totalViews)} ${tr.analytics.viewsSuffix}`}
                  className="group flex h-full min-w-0 flex-1 items-end rounded-sm px-0.5 py-0.5 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "block w-full rounded-t-sm transition-colors",
                      point.totalViews > 0
                        ? "bg-primary group-hover:bg-primary/85"
                        : "bg-muted",
                    )}
                    style={{
                      height:
                        point.totalViews > 0 ? `${heightPercent}%` : "2px",
                    }}
                  />
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="flex-col items-start gap-1 py-2"
                >
                  <span className="font-semibold tabular-nums">
                    {point.label}
                  </span>
                  <div className="flex w-full items-center justify-between gap-4 tabular-nums">
                    <span className="opacity-80">
                      {tr.analytics.kpiTotalViews}
                    </span>
                    <span className="font-semibold">
                      {formatCount(point.totalViews)}
                    </span>
                  </div>
                  <div className="flex w-full items-center justify-between gap-4 tabular-nums">
                    <span className="opacity-80">{tr.analytics.menuLabel}</span>
                    <span>{formatCount(point.menuViews)}</span>
                  </div>
                  <div className="flex w-full items-center justify-between gap-4 tabular-nums">
                    <span className="opacity-80">
                      {tr.analytics.productOpenLabel}
                    </span>
                    <span>{formatCount(point.productOpens)}</span>
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div className="mt-2 flex items-center gap-1 border-t border-border pt-2 sm:gap-1.5">
          {series.map((point, index) => {
            const visible = shouldShowDailyAxisLabel(
              index,
              series.length,
              range,
            );
            return (
              <div
                key={point.date}
                className="min-w-0 flex-1 text-center text-[11px] text-muted-foreground tabular-nums"
              >
                {visible ? (
                  <span className="block truncate">{point.label}</span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const HOURLY_TICK_INDICES = new Set([0, 6, 12, 18, 23]);

function HourlyDistributionChart({
  distribution,
  timezoneLabel,
}: {
  distribution: HourlyViewPoint[];
  timezoneLabel: string;
}) {
  let maxViews = 0;
  for (const point of distribution) {
    if (point.views > maxViews) {
      maxViews = point.views;
    }
  }

  return (
    <section
      aria-label={tr.analytics.peakHoursTitle}
      className="rounded-lg border border-border bg-card p-5"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {tr.analytics.peakHoursTitle}
          </h2>
          <p className="text-xs text-muted-foreground">
            {tr.analytics.peakHoursSubtitle}
          </p>
        </div>
        <Badge
          variant="outline"
          className="font-normal text-muted-foreground tabular-nums"
        >
          {timezoneLabel}
        </Badge>
      </div>

      <div className="flex h-44 flex-col justify-end">
        <div className="grid h-36 grid-cols-[repeat(24,minmax(0,1fr))] items-end gap-0.5 sm:gap-1">
          {distribution.map((point) => {
            const heightPercent = getBarHeightPercent(point.views, maxViews);

            return (
              <Tooltip key={point.hour}>
                <TooltipTrigger
                  type="button"
                  aria-label={`${point.label}: ${formatCount(point.views)} ${tr.analytics.viewsSuffix}`}
                  className="group flex h-full min-w-0 items-end rounded-sm py-0.5 transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <span
                    className={cn(
                      "block w-full rounded-t-xs transition-colors",
                      point.views === 0
                        ? "bg-muted"
                        : point.isPeak
                          ? "bg-primary group-hover:bg-primary/85"
                          : "bg-muted-foreground/25 group-hover:bg-muted-foreground/45",
                    )}
                    style={{
                      height: point.views > 0 ? `${heightPercent}%` : "2px",
                    }}
                  />
                </TooltipTrigger>
                <TooltipContent
                  side="top"
                  className="flex-col items-start gap-0.5 py-1.5"
                >
                  <span className="font-semibold tabular-nums">
                    {point.label}
                  </span>
                  <span className="tabular-nums">
                    {formatCount(point.views)} {tr.analytics.viewsSuffix}
                  </span>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>

        <div className="mt-2 grid grid-cols-[repeat(24,minmax(0,1fr))] gap-0.5 border-t border-border pt-2 sm:gap-1">
          {distribution.map((point, index) => (
            <div
              key={point.hour}
              className="text-center text-[11px] text-muted-foreground tabular-nums"
            >
              {HOURLY_TICK_INDICES.has(index) ? point.hour : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AnalyticsDashboard({
  restaurantId,
  report,
}: AnalyticsDashboardProps) {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();
  const lastAutoRefreshAtRef = useRef<number>(0);
  const basePath = `/dashboard/${restaurantId}`;

  useEffect(() => {
    const triggerRefresh = () => {
      if (document.visibilityState !== "visible") {
        return;
      }
      const now = Date.now();
      if (now - lastAutoRefreshAtRef.current < 3_000) {
        return;
      }
      lastAutoRefreshAtRef.current = now;
      startTransition(() => {
        router.refresh();
      });
    };

    document.addEventListener("visibilitychange", triggerRefresh);
    window.addEventListener("focus", triggerRefresh);

    return () => {
      document.removeEventListener("visibilitychange", triggerRefresh);
      window.removeEventListener("focus", triggerRefresh);
    };
  }, [router]);

  function handleManualRefresh() {
    lastAutoRefreshAtRef.current = Date.now();
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.analytics.title}
        description={tr.analytics.description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isRefreshing}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "shadow-none",
              )}
            >
              <RefreshCw
                className={cn("size-3.5", isRefreshing ? "animate-spin" : "")}
              />
              <span>{tr.analytics.refreshButton}</span>
            </button>

            <div
              role="group"
              aria-label="Zaman aralığı"
              className="inline-flex overflow-hidden rounded-md border border-border bg-card"
            >
              <Link
                href={`${basePath}/analytics?range=7d`}
                prefetch={false}
                className={cn(
                  "inline-flex h-(--control-height) items-center justify-center px-3.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm",
                  report.range === "7d"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {tr.analytics.range7d}
              </Link>
              <Link
                href={`${basePath}/analytics?range=30d`}
                prefetch={false}
                className={cn(
                  "inline-flex h-(--control-height) items-center justify-center border-l border-border px-3.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:text-sm",
                  report.range === "30d"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {tr.analytics.range30d}
              </Link>
            </div>
          </div>
        }
      />

      {!report.hasAnyData ? (
        <EmptyState
          icon={<BarChart3 className="size-5" />}
          title={tr.analytics.emptyTitle}
          description={tr.analytics.emptyDescription}
          action={
            <Link
              href={`${basePath}/qr`}
              className={cn(
                buttonVariants({ variant: "default", size: "sm" }),
                "shadow-none",
              )}
            >
              <QrCode className="size-3.5" />
              <span>{tr.analytics.emptyCta}</span>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <section
            aria-label="Özet Metrikler"
            className="overflow-hidden rounded-lg border border-border bg-card"
          >
            <div className="grid grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5 p-4 sm:p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  {tr.analytics.kpiTotalViews}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    {formatCount(report.summary.totalViews)}
                  </p>
                  <DeltaBadge
                    deltaPercent={report.summary.totalViewsDeltaPercent}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {tr.analytics.kpiTotalViewsSub}
                </p>
              </div>

              <div className="space-y-1.5 border-l border-border p-4 sm:p-5">
                <p className="text-xs font-medium text-muted-foreground">
                  {tr.analytics.kpiMenuViews}
                </p>
                <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {formatCount(report.summary.menuViews)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tr.analytics.kpiMenuViewsSub}
                </p>
              </div>

              <div className="space-y-1.5 border-t border-border p-4 sm:p-5 lg:border-t-0 lg:border-l">
                <p className="text-xs font-medium text-muted-foreground">
                  {tr.analytics.kpiProductOpens}
                </p>
                <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {formatCount(report.summary.productOpens)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {tr.analytics.kpiProductOpensSub}
                </p>
              </div>

              <div className="space-y-1.5 border-t border-l border-border p-4 sm:p-5 lg:border-t-0">
                <p className="text-xs font-medium text-muted-foreground">
                  {tr.analytics.kpiPeakHour}
                </p>
                <p className="text-xl font-semibold tracking-tight text-foreground tabular-nums sm:text-2xl">
                  {report.summary.peakHourLabel ?? tr.analytics.noPeakHour}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatCount(report.summary.peakHourViews)}{" "}
                  {tr.analytics.kpiPeakHourViewsSuffix}
                </p>
              </div>
            </div>
          </section>

          <DailyTrendChart series={report.dailySeries} range={report.range} />

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <HourlyDistributionChart
                distribution={report.hourlyDistribution}
                timezoneLabel={report.timezoneLabel}
              />
            </div>

            <section
              aria-label={tr.analytics.topProductsTitle}
              className="overflow-hidden rounded-lg border border-border bg-card lg:col-span-5"
            >
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-base font-semibold tracking-tight text-foreground">
                  {tr.analytics.topProductsTitle}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {tr.analytics.topProductsSubtitle}
                </p>
              </div>

              {report.topProducts.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                  {tr.analytics.topProductsEmpty}
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {report.topProducts.map((item, index) => (
                    <li
                      key={item.productId}
                      className="flex items-center gap-3 px-5 py-3.5"
                    >
                      <span className="w-5 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      {item.imageUrl ? (
                        <div className="relative size-9 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
                          <Image
                            src={item.imageUrl}
                            alt={item.name}
                            fill
                            sizes="36px"
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                          <UtensilsCrossed className="size-4" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="truncate text-sm font-medium text-foreground">
                            {item.name}
                          </p>
                          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                            {formatPrice(item.price, report.currency)}
                          </span>
                        </div>

                        <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.min(100, Math.max(0, item.sharePercent))}%`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="shrink-0 text-right tabular-nums">
                        <p className="text-sm font-semibold text-foreground">
                          {formatCount(item.opens)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          %{item.sharePercent}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
