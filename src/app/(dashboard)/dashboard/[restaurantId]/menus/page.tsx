import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MenuManager } from "@/components/dashboard/menu-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function MenusPageContent({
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
  try {
    [restaurant, menus] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.menuService.listMenus(restaurantId, session.user.id),
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return (
    <MenuManager
      restaurantId={restaurant.id}
      restaurantName={restaurant.name}
      initialMenus={menus}
    />
  );
}

function MenusPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function RestaurantMenusPage(
  props: PageProps<"/dashboard/[restaurantId]/menus">,
) {
  return (
    <Suspense fallback={<MenusPageSkeleton />}>
      <MenusPageContent params={props.params} />
    </Suspense>
  );
}
