import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Layers,
  QrCode,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getServerSession } from "@/infrastructure/auth/session";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

async function AuthenticatedHomeRedirect() {
  const session = await getServerSession();
  if (session) {
    redirect("/dashboard");
  }
  return null;
}

const FEATURES = [
  {
    icon: QrCode,
    title: "Anında QR Menü",
    description:
      "Özel web adresinizle müşterilerinize hızlı, mobil uyumlu ve sade bir dijital menü sunun.",
  },
  {
    icon: Layers,
    title: "Çoklu Menü ve Şube",
    description:
      "Restoranlarınızı, menülerinizi, kategorilerinizi ve ürün seçeneklerinizi tek yerden yönetin.",
  },
  {
    icon: ShieldCheck,
    title: "Güvenli Bulut Altyapısı",
    description:
      "Google hesabınızla saniyeler içinde giriş yapın, verilerinizi güvenle saklayın.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Suspense fallback={null}>
        <AuthenticatedHomeRedirect />
      </Suspense>

      <header className="border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
          >
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <UtensilsCrossed className="size-4" />
            </span>
            <span>{tr.common.appName}</span>
          </Link>

          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            {tr.home.ctaLogin}
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4">
            {tr.home.badge}
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {tr.home.title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            {tr.home.description}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/login"
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 px-6 text-sm",
              )}
            >
              <span>{tr.home.ctaLogin}</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title} className="border border-border ring-0 shadow-none">
                <CardHeader className="space-y-2">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-4" />
                  </div>
                  <CardTitle className="text-base">{feature.title}</CardTitle>
                  <CardDescription className="leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
