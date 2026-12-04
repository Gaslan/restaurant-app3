import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AiMenuImporter } from "@/components/dashboard/ai-menu-importer";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function MenuImportPageContent({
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
  let quota;
  try {
    [restaurant, menus, quota] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.menuService.listMenus(restaurantId, session.user.id),
      container.menuImportService.getImportQuotaStatus(session.user.id),
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return (
    <AiMenuImporter
      restaurantId={restaurant.id}
      restaurantName={restaurant.name}
      currency={restaurant.currency}
      existingMenus={menus}
      initialQuota={quota}
    />
  );
}

function MenuImportPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-7 w-40 rounded-md" />
      </div>
      <Skeleton className="h-64 w-full rounded-lg" />
    </div>
  );
}

export default function RestaurantMenuImportPage(props: {
  params: Promise<{ restaurantId: string }>;
}) {
  return (
    <Suspense fallback={<MenuImportPageSkeleton />}>
      <MenuImportPageContent params={props.params} />
    </Suspense>
  );
}
