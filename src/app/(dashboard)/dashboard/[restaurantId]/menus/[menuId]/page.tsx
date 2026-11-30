import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CategoryManager } from "@/components/dashboard/category-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function CategoriesPageContent({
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
  try {
    [restaurant, menu, categories] = await Promise.all([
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
    ]);
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return (
    <CategoryManager
      restaurantId={restaurant.id}
      menu={{
        id: menu.id,
        name: menu.name,
        description: menu.description,
        isActive: menu.isActive,
      }}
      initialCategories={categories}
    />
  );
}

function CategoriesPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-44" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-22 w-full rounded-xl" />
        <Skeleton className="h-22 w-full rounded-xl" />
        <Skeleton className="h-22 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function MenuCategoriesPage(
  props: PageProps<"/dashboard/[restaurantId]/menus/[menuId]">,
) {
  return (
    <Suspense fallback={<CategoriesPageSkeleton />}>
      <CategoriesPageContent params={props.params} />
    </Suspense>
  );
}
