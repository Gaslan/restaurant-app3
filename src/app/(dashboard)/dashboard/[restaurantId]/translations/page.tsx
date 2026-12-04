import { Suspense } from "react";
import { notFound } from "next/navigation";
import { TranslationStudio } from "@/components/dashboard/translation-studio";
import { Skeleton } from "@/components/ui/skeleton";
import { isTargetLocaleCode, type TargetLocaleCode } from "@/core/domain";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

interface TranslationsPageProps {
  params: Promise<{ restaurantId: string }>;
  searchParams: Promise<{ locale?: string | string[] }>;
}

function resolveTargetLocaleParam(
  rawLocale: string | string[] | undefined,
): TargetLocaleCode {
  const candidate = Array.isArray(rawLocale) ? rawLocale[0] : rawLocale;
  return isTargetLocaleCode(candidate) ? candidate : "en";
}

async function TranslationsPageContent({
  params,
  searchParams,
}: TranslationsPageProps) {
  const [{ restaurantId }, resolvedSearchParams, session] = await Promise.all([
    params,
    searchParams,
    requireSession(),
  ]);

  const activeLocale = resolveTargetLocaleParam(resolvedSearchParams.locale);

  let workspace;
  try {
    workspace = await container.translationService.getTranslationWorkspace(
      restaurantId,
      session.user.id,
      activeLocale,
    );
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return <TranslationStudio key={workspace.activeLocale} workspace={workspace} />;
}

function TranslationsPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-live="polite">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-7 w-36 rounded-md" />
      </div>

      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border lg:grid-cols-4">
        <Skeleton className="h-24 rounded-none bg-card" />
        <Skeleton className="h-24 rounded-none bg-card" />
        <Skeleton className="h-24 rounded-none bg-card" />
        <Skeleton className="h-24 rounded-none bg-card" />
      </div>

      <Skeleton className="h-18 w-full rounded-lg" />
      <Skeleton className="h-96 w-full rounded-lg" />
    </div>
  );
}

export default function RestaurantTranslationsPage(
  props: TranslationsPageProps,
) {
  return (
    <Suspense fallback={<TranslationsPageSkeleton />}>
      <TranslationsPageContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}
