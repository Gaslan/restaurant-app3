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
    <div className="flex min-h-dvh bg-muted/30">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-sidebar-border lg:bg-sidebar lg:p-4">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="mt-6 h-14 w-full rounded-lg" />
        <div className="mt-6 space-y-2">
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      </aside>
      <div className="flex-1 p-6 lg:p-8">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-6 h-48 w-full rounded-xl" />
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
