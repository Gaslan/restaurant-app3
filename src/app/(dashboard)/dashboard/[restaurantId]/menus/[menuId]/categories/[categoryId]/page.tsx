import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductListManager } from "@/components/dashboard/product-list-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function CategoryProductsPageContent({
  params,
}: {
  params: Promise<{ restaurantId: string; menuId: string; categoryId: string }>;
}) {
  const [{ restaurantId, menuId, categoryId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let restaurant;
  let menu;
  let category;
  let products;
  try {
    [restaurant, menu, category, products] = await Promise.all([
      container.restaurantService.getOwnedRestaurant(
        restaurantId,
        session.user.id,
      ),
      container.menuService.getOwnedMenu(
        restaurantId,
        menuId,
        session.user.id,
      ),
      container.categoryService.getOwnedCategory(
        restaurantId,
        menuId,
        categoryId,
        session.user.id,
      ),
      container.productService.listProducts(
        restaurantId,
        menuId,
        categoryId,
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
    <ProductListManager
      restaurantId={restaurant.id}
      currency={restaurant.currency}
      menu={{
        id: menu.id,
        name: menu.name,
      }}
      category={{
        id: category.id,
        name: category.name,
        description: category.description,
        isActive: category.isActive,
      }}
      initialProducts={products}
    />
  );
}

function CategoryProductsPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-64" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>
      <div className="space-y-2.5">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function CategoryProductsPage(props: {
  params: Promise<{ restaurantId: string; menuId: string; categoryId: string }>;
}) {
  return (
    <Suspense fallback={<CategoryProductsPageSkeleton />}>
      <CategoryProductsPageContent params={props.params} />
    </Suspense>
  );
}
