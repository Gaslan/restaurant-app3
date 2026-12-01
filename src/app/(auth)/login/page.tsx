import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { UtensilsCrossed } from "lucide-react";
import { LoginCard } from "@/components/dashboard/login-card";
import { Skeleton } from "@/components/ui/skeleton";
import { getServerSession } from "@/infrastructure/auth/session";
import { tr } from "@/lib/i18n/tr";

async function LoginGate() {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }

  return <LoginCard />;
}

function LoginCardFallback() {
  return (
    <div className="w-full max-w-md rounded-xl border border-border bg-card p-6">
      <Skeleton className="mx-auto h-6 w-48" />
      <Skeleton className="mx-auto mt-3 h-4 w-64" />
      <Skeleton className="mt-6 h-11 w-full" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh flex-col justify-between bg-muted/30 px-4 py-8 sm:px-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-80"
        >
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <UtensilsCrossed className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">
            {tr.common.appName}
          </span>
        </Link>
      </header>

      <main className="my-8 flex flex-1 items-center justify-center">
        <Suspense fallback={<LoginCardFallback />}>
          <LoginGate />
        </Suspense>
      </main>

      <footer className="text-center text-xs text-muted-foreground">
        {tr.common.appName} &mdash; Çoklu Kiracılı Restoran ve Dijital QR Menü
        Platformu
      </footer>
    </div>
  );
}
