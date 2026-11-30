import { Suspense } from "react";
import { redirect } from "next/navigation";
import { UtensilsCrossed } from "lucide-react";
import { OnboardingForm } from "@/components/dashboard/onboarding-form";
import { SignOutButton } from "@/components/dashboard/sign-out-button";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/infrastructure/auth/session";
import { container } from "@/infrastructure/container";
import { tr } from "@/lib/i18n/tr";

async function OnboardingGate() {
  const session = await requireSession();
  const restaurants = await container.restaurantService.getUserRestaurants(
    session.user.id,
  );

  if (restaurants.length > 0) {
    redirect(`/dashboard/${restaurants[0].id}`);
  }

  return (
    <>
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UtensilsCrossed className="size-4" />
            </span>
            <span className="font-semibold tracking-tight text-foreground">
              {tr.common.appName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-muted-foreground sm:inline">
              {session.user.email}
            </span>
            <SignOutButton variant="ghost" size="sm" />
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <OnboardingForm />
      </main>
    </>
  );
}

function OnboardingFallback() {
  return (
    <div className="flex flex-1 flex-col">
      <div className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-8 w-24" />
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-10">
        <Skeleton className="h-[460px] w-full rounded-xl" />
      </div>
    </div>
  );
}

export default function OnboardingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-muted/30">
      <Suspense fallback={<OnboardingFallback />}>
        <OnboardingGate />
      </Suspense>
    </div>
  );
}
