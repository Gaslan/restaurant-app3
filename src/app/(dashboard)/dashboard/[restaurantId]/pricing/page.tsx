import { Suspense } from "react";
import { notFound } from "next/navigation";
import { BulkPricingManager } from "@/components/dashboard/bulk-pricing-manager";
import { Skeleton } from "@/components/ui/skeleton";
import { ForbiddenError, NotFoundError } from "@/core/errors/domain-errors";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function PricingPageContent({
  params,
}: {
  params: Promise<{ restaurantId: string }>;
}) {
  const [{ restaurantId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  let scopeOptions;
  try {
    scopeOptions = await container.bulkPricingService.getPricingScopeOptions(
      restaurantId,
      session.user.id,
    );
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      notFound();
    }
    throw error;
  }

  return <BulkPricingManager scopeOptions={scopeOptions} />;
}

function PricingPageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 border-b border-border pb-5">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Skeleton className="h-[440px] rounded-lg lg:col-span-5" />
        <Skeleton className="h-[320px] rounded-lg lg:col-span-7" />
      </div>
    </div>
  );
}

export default function RestaurantPricingPage(props: {
  params: Promise<{ restaurantId: string }>;
}) {
  return (
    <Suspense fallback={<PricingPageSkeleton />}>
      <PricingPageContent params={props.params} />
    </Suspense>
  );
}
