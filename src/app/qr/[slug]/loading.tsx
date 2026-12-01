import { UtensilsCrossed } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { tr } from "@/lib/i18n/tr";

export default function PublicQrLoading() {
  return (
    <div
      className="min-h-dvh bg-background text-foreground"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-center space-y-3 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <UtensilsCrossed className="size-3.5 animate-pulse" />
            <span>{tr.qr.loadingMenu}</span>
          </div>
          <Skeleton className="size-24 rounded-2xl sm:size-28" />
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>

        <div className="mt-10 space-y-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
