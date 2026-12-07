import { Suspense } from "react";
import { notFound } from "next/navigation";
import { MenuContentManager } from "@/components/dashboard/menu-content-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function MenuContentPageContent({
  params,
}: {
  params: Promise<{ restaurantId: string; menuId: string }>;
}) {
  const [{ restaurantId, menuId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let restaurant;
  let menu;
  let categories;
  let products;
  try {
    [restaurant, menu, categories, products] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.menuService.getOwnedMenu(
        restaurantId,
        menuId,
        session.user.id,
      ),
      container.categoryService.listCategories(
        restaurantId,
        menuId,
        session.user.id,
      ),
      container.productService.listProductsByMenu(
        restaurantId,
        menuId,
        session.user.id,
      ),
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return (
    <MenuContentManager
      restaurantId={restaurant.id}
      currency={restaurant.currency}
      menu={{
        id: menu.id,
        name: menu.name,
        description: menu.description,
        isActive: menu.isActive,
      }}
      initialCategories={categories}
      initialProducts={products}
    />
  );
}

function MenuContentPageSkeleton() {
  return (
    <div className="space-y-5">
      <div className="space-y-2.5 border-b border-border/70 pb-4">
        <Skeleton className="h-3.5 w-36" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Skeleton className="h-7 w-44" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-28 rounded-md" />
            <Skeleton className="h-10 w-32 rounded-md" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Skeleton className="h-10 w-full rounded-md sm:w-72" />
        <Skeleton className="h-10 w-full rounded-md sm:w-44" />
      </div>

      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-28 rounded-md" />
              <Skeleton className="h-5 w-6 rounded-md" />
            </div>
            <Skeleton className="size-10 rounded-md" />
          </div>
          <div className="divide-y divide-border/50 border-t border-border/60">
            <div className="px-4 py-3">
              <Skeleton className="h-6 w-full rounded" />
            </div>
            <div className="px-4 py-3">
              <Skeleton className="h-6 w-full rounded" />
            </div>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-border/80 bg-card">
          <div className="flex items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-32 rounded-md" />
              <Skeleton className="h-5 w-6 rounded-md" />
            </div>
            <Skeleton className="size-10 rounded-md" />
          </div>
          <div className="border-t border-border/60 px-4 py-3">
            <Skeleton className="h-6 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MenuCategoriesPage(
  props: PageProps<"/dashboard/[restaurantId]/menus/[menuId]">,
) {
  return (
    <Suspense fallback={<MenuContentPageSkeleton />}>
      <MenuContentPageContent params={props.params} />
    </Suspense>
  );
}
