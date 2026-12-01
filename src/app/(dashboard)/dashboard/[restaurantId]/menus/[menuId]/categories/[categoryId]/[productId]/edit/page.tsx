import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/dashboard/product-form";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function EditProductPageContent({
  params,
}: {
  params: Promise<{
    restaurantId: string;
    menuId: string;
    categoryId: string;
    productId: string;
  }>;
}) {
  const [{ restaurantId, menuId, categoryId, productId }, session] =
    await Promise.all([params, requireSession()]);

  let restaurant;
  let menu;
  let category;
  let product;
  try {
    [restaurant, menu, category, product] = await Promise.all([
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
      container.productService.getOwnedProduct(
        restaurantId,
        menuId,
        categoryId,
        productId,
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
    <ProductForm
      mode="edit"
      restaurantId={restaurant.id}
      currency={restaurant.currency}
      menu={{
        id: menu.id,
        name: menu.name,
      }}
      category={{
        id: category.id,
        name: category.name,
      }}
      initialProduct={product}
    />
  );
}

function EditProductFormSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Skeleton className="h-4 w-72" />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </div>
          <Skeleton className="h-9 w-40 rounded-lg" />
        </div>
      </div>
      <Skeleton className="h-80 w-full rounded-xl" />
      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-56 w-full rounded-xl" />
    </div>
  );
}

export default function EditProductPage(props: {
  params: Promise<{
    restaurantId: string;
    menuId: string;
    categoryId: string;
    productId: string;
  }>;
}) {
  return (
    <Suspense fallback={<EditProductFormSkeleton />}>
      <EditProductPageContent params={props.params} />
    </Suspense>
  );
}
