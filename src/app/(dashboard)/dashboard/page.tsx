import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { tr } from "@/lib/i18n/tr";

async function DashboardRedirectGate() {
  const session = await requireSession();
  const restaurants = await container.restaurantService.getUserRestaurants(
    session.user.id,
  );

  if (restaurants.length === 0) {
    return redirect("/onboarding");
  }

  return redirect(`/dashboard/${restaurants[0].id}`);
}

function DashboardRedirectFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-muted/30">
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin" />
        <span>{tr.common.loading}</span>
      </div>
    </div>
  );
}

export default function DashboardIndexPage() {
  return (
    <Suspense fallback={<DashboardRedirectFallback />}>
      <DashboardRedirectGate />
    </Suspense>
  );
}
