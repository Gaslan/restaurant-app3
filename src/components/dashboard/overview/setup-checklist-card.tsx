import Link from "next/link";
import { ArrowRight, CheckCircle2, Circle, QrCode } from "lucide-react";
import type { DashboardSetupStep } from "@/application/services/dashboard.service";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SetupChecklistCardProps {
  restaurantId: string;
  steps: DashboardSetupStep[];
  completedSteps: number;
  totalSteps: number;
  completionPercent: number;
}

export function SetupChecklistCard({
  restaurantId,
  steps,
  completedSteps,
  totalSteps,
  completionPercent,
}: SetupChecklistCardProps) {
  if (completionPercent === 100) {
    return (
      <section
        aria-label="Kurulum Durumu"
        className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-4" />
          </div>
          <div className="min-w-0 space-y-1">
            <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              Kurulum Tamamlandı — QR menünüz müşterilerinize sunulmaya hazır
            </h2>
            <p className="text-xs text-muted-foreground tabular-nums">
              {completedSteps} / {totalSteps} adım tamamlandı
            </p>
          </div>
        </div>

        <Link
          href={`/dashboard/${restaurantId}/qr`}
          className={cn(
            buttonVariants({ variant: "default", size: "sm" }),
            "shrink-0 shadow-none",
          )}
        >
          <QrCode className="size-3.5" />
          <span>QR Kodu İndir</span>
        </Link>
      </section>
    );
  }

  return (
    <section
      aria-label="QR Menü Kurulum Rehberi"
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <div className="space-y-3 border-b border-border p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
              QR Menü Kurulum Rehberi
            </h2>
            <p className="text-xs text-muted-foreground">
              Menünüzü eksiksiz yayına almak için kalan adımları tamamlayın.
            </p>
          </div>
          <span className="shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
            {completedSteps} / {totalSteps}
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuenow={completionPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Kurulum ilerleme oranı"
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${completionPercent}%` }}
          />
        </div>
      </div>

      <ul className="divide-y divide-border">
        {steps.map((step) => (
          <li
            key={step.key}
            className="flex items-center justify-between gap-4 px-5 py-3.5"
          >
            <div className="flex min-w-0 items-start gap-3">
              {step.completed ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground/60" />
              )}
              <div className="min-w-0 space-y-0.5">
                <p
                  className={cn(
                    "text-sm font-medium",
                    step.completed
                      ? "text-muted-foreground"
                      : "text-foreground",
                  )}
                >
                  {step.title}
                </p>
                {!step.completed ? (
                  <p className="text-xs text-muted-foreground">
                    {step.description}
                  </p>
                ) : null}
              </div>
            </div>

            {step.completed ? (
              <span className="shrink-0 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Tamamlandı
              </span>
            ) : (
              <Link
                href={step.href}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground transition-colors hover:text-primary focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <span>Tamamla</span>
                <ArrowRight className="size-3.5" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
