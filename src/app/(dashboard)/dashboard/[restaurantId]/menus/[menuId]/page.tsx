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
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-44" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-32 rounded-lg" />
            <Skeleton className="h-9 w-36 rounded-lg" />
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="space-y-2.5 rounded-xl border p-4">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
        </div>
        <div className="space-y-2.5 rounded-xl border p-4">
          <Skeleton className="h-12 w-full rounded-lg" />
          <Skeleton className="h-16 w-full rounded-lg" />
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
