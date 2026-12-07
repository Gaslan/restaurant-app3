import { Suspense, type ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";

async function DashboardLayoutGuard({
  params,
  children,
}: {
  params: Promise<{ restaurantId: string }>;
  children: ReactNode;
}) {
  const [{ restaurantId }, session] = await Promise.all([
    params,
    requireSession(),
  ]);

  const [restaurants, subscriptionSummary] = await Promise.all([
    container.restaurantService.getUserRestaurants(session.user.id),
    container.subscriptionService.getSubscriptionSummary(session.user.id),
  ]);

  if (restaurants.length === 0) {
    redirect("/onboarding");
  }

  const activeRestaurant = restaurants.find((item) => item.id === restaurantId);
  if (!activeRestaurant) {
    notFound();
  }

  return (
    <DashboardShell
      user={{
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        image: session.user.image ?? null,
      }}
      activeRestaurant={{
        id: activeRestaurant.id,
        name: activeRestaurant.name,
        slug: activeRestaurant.slug,
        currency: activeRestaurant.currency,
        logo: activeRestaurant.logo,
        branding: {
          primaryColor: activeRestaurant.branding.primaryColor,
        },
      }}
      restaurants={restaurants.map((item) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        currency: item.currency,
        logo: item.logo,
        branding: {
          primaryColor: item.branding.primaryColor,
        },
      }))}
      canCreateMore={subscriptionSummary.canCreateRestaurant}
    >
      {children}
    </DashboardShell>
  );
}

function DashboardLayoutSkeleton() {
  return (
    <div className="flex h-svh w-full overflow-hidden bg-sidebar">
      <aside className="hidden w-64 shrink-0 flex-col justify-between p-4 md:flex">
        <div>
          <Skeleton className="h-12 w-full rounded-md" />
          <div className="mt-6 space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="mt-6 space-y-2">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        </div>
        <Skeleton className="h-12 w-full rounded-md" />
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background md:m-2 md:ml-0 md:rounded-xl md:border md:border-border">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4 sm:px-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-10 w-28 rounded-md" />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">
            <Skeleton className="h-12 w-64" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardRestaurantLayout(
  props: LayoutProps<"/dashboard/[restaurantId]">,
) {
  return (
    <Suspense fallback={<DashboardLayoutSkeleton />}>
      <DashboardLayoutGuard params={props.params}>
        {props.children}
      </DashboardLayoutGuard>
    </Suspense>
  );
}
