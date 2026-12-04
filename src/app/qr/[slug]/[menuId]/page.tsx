import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicMenuDetailCached } from "@/app/qr/_lib/public-qr-data";
import { PublicMenuView } from "@/components/qr/public-menu-view";
import { QrBrandProvider } from "@/components/qr/qr-brand-provider";
import { QrPageViewTracker } from "@/components/qr/qr-page-view-tracker";
import { Skeleton } from "@/components/ui/skeleton";
import { tr } from "@/lib/i18n/tr";

function resolveLangParam(
  rawLang: string | string[] | undefined,
): string | undefined {
  return Array.isArray(rawLang) ? rawLang[0] : rawLang;
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<"/qr/[slug]/[menuId]">): Promise<Metadata> {
  const [{ slug, menuId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const data = await getPublicMenuDetailCached(
    slug,
    menuId,
    resolveLangParam(resolvedSearchParams.lang),
  );

  if (!data) {
    return {
      title: tr.qr.notFoundTitle,
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `${data.activeMenu.name} — ${data.restaurant.name}`,
    description:
      data.activeMenu.description ||
      data.restaurant.description ||
      `${data.restaurant.name} ${data.activeMenu.name}`,
  };
}

async function MenuDetailContent({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; menuId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ slug, menuId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const data = await getPublicMenuDetailCached(
    slug,
    menuId,
    resolveLangParam(resolvedSearchParams.lang),
  );

  if (!data) {
    notFound();
  }

  return (
    <QrBrandProvider
      branding={data.restaurant.branding}
      dir={data.restaurant.dir}
      lang={data.restaurant.activeLocale}
    >
      <QrPageViewTracker
        slug={data.restaurant.slug}
        type="menu"
        menuId={data.activeMenu.id}
      />
      <PublicMenuView data={data} />
    </QrBrandProvider>
  );
}

function MenuDetailSkeleton() {
  return (
    <div className="min-h-dvh bg-background">
      <div className="border-b">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-9 rounded-full" />
            <Skeleton className="h-5 w-36" />
          </div>
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>
      <div className="border-b">
        <div className="mx-auto flex max-w-4xl gap-2 px-4 py-2.5">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
      </div>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        <Skeleton className="h-8 w-44" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}

export default function PublicQrMenuPage(
  props: PageProps<"/qr/[slug]/[menuId]">,
) {
  return (
    <Suspense fallback={<MenuDetailSkeleton />}>
      <MenuDetailContent
        params={props.params}
        searchParams={props.searchParams}
      />
    </Suspense>
  );
}
