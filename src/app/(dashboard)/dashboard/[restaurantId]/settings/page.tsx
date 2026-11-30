import { Suspense } from "react";
import { notFound } from "next/navigation";
import { RestaurantSettingsTabs } from "@/components/dashboard/restaurant-settings-tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function SettingsPageContent({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const [{ restaurantId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let restaurant;
  try {
    restaurant = await container.restaurantService.getOwnedRestaurant(
      restaurantId,
      session.user.id,
    );
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return <RestaurantSettingsTabs restaurant={restaurant} />;
}

function SettingsPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Skeleton className="h-10 w-full max-w-xl rounded-lg" />
      <div className="grid gap-6 lg:grid-cols-12">
        <Skeleton className="h-[460px] rounded-xl lg:col-span-7" />
        <Skeleton className="h-[380px] rounded-xl lg:col-span-5" />
      </div>
    </div>
  );
}

export default function RestaurantSettingsPage(
  props: PageProps<"/dashboard/[restaurantId]/settings">,
) {
  return (
    <Suspense fallback={<SettingsPageSkeleton />}>
      <SettingsPageContent params={props.params} />
    </Suspense>
  );
}
