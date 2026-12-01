import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicMenuDetailCached } from "@/app/qr/_lib/public-qr-data";
import { PublicMenuView } from "@/components/qr/public-menu-view";
import { QrBrandProvider } from "@/components/qr/qr-brand-provider";
import { Skeleton } from "@/components/ui/skeleton";
import { tr } from "@/lib/i18n/tr";

export async function generateMetadata({
  params,
}: PageProps<"/qr/[slug]/[menuId]">): Promise<Metadata> {
  const { slug, menuId } = await params;
  const data = await getPublicMenuDetailCached(slug, menuId);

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
      `${data.restaurant.name} ${data.activeMenu.name} menüsü.`,
  };
}

async function MenuDetailContent({
  params,
}: {
  params: Promise<{ slug: string; menuId: string }>;
}) {
  const { slug, menuId } = await params;
  const data = await getPublicMenuDetailCached(slug, menuId);

  if (!data) {
    notFound();
  }

  return (
    <QrBrandProvider branding={data.restaurant.branding}>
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
      <MenuDetailContent params={props.params} />
    </Suspense>
  );
}
