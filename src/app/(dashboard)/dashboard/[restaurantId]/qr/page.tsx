import { Suspense } from "react";
import { notFound } from "next/navigation";
import { QrCodeCenter } from "@/components/dashboard/qr-code-center";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function QrPageContent({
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

  const baseAppUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");
  const publicUrl = `${baseAppUrl}/qr/${restaurant.slug}`;

  return <QrCodeCenter restaurant={restaurant} publicUrl={publicUrl} />;
}

function QrPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-36 rounded-xl" />
        </div>
        <Skeleton className="h-[460px] rounded-xl lg:col-span-5" />
      </div>
    </div>
  );
}

export default function RestaurantQrPage(
  props: PageProps<"/dashboard/[restaurantId]/qr">,
) {
  return (
    <Suspense fallback={<QrPageSkeleton />}>
      <QrPageContent params={props.params} />
    </Suspense>
  );
}
