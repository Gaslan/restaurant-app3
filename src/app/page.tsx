import { cache, Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { MarketingNavbar } from "@/components/marketing/marketing-navbar";
import { MarketingHero } from "@/components/marketing/marketing-hero";
import { MarketingSocialProof } from "@/components/marketing/marketing-social-proof";
import { MarketingPreview } from "@/components/marketing/marketing-preview";
import { MarketingFeatures } from "@/components/marketing/marketing-features";
import { MarketingHowItWorks } from "@/components/marketing/marketing-how-it-works";
import { MarketingTestimonials } from "@/components/marketing/marketing-testimonials";
import { MarketingPricing } from "@/components/marketing/marketing-pricing";
import { MarketingFaq } from "@/components/marketing/marketing-faq";
import { MarketingFooter } from "@/components/marketing/marketing-footer";
import { getServerSession } from "@/infrastructure/auth/session";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `${tr.common.appName} — Restoranlar İçin Yeni Nesil QR Menü ve Yönetim Paneli`,
  description:
    "Kağıt menünüzü dakikalar içinde canlı QR menüye dönüştürün. AI ile fotoğraftan menü aktarma, anlık toplu fiyat güncelleme, TGK 14 alerjen filtresi ve baskıya hazır A6/masa çadırı PDF.",
  openGraph: {
    type: "website",
    locale: "tr_TR",
    title: `${tr.common.appName} — Restoranlar İçin Yeni Nesil QR Menü ve Yönetim Paneli`,
    description:
      "AI ile fotoğraftan menü aktarma, anlık toplu fiyat güncelleme, TGK 14 alerjen uyumu ve baskıya hazır A6/masa çadırı PDF çıktısı ile dijital QR menünüzü hemen yayınlayın.",
  },
};

const getSafeSession = cache(async () => {
  try {
    return await getServerSession();
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
});

function GuestNavbarActions() {
  return (
    <>
      <Link
        href="/login"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
      >
        Giriş Yap
      </Link>
      <Link
        href="/login"
        className={cn(buttonVariants({ variant: "default", size: "sm" }))}
      >
        Ücretsiz Başla
      </Link>
    </>
  );
}

async function NavbarActions() {
  const session = await getSafeSession();
  if (session) {
    return (
      <Link
        href="/dashboard"
        className={cn(buttonVariants({ variant: "default", size: "sm" }))}
      >
        Panele Git
      </Link>
    );
  }
  return <GuestNavbarActions />;
}

function GuestHeroPrimaryCta() {
  return (
    <Link
      href="/login"
      className={cn(
        buttonVariants({ variant: "default", size: "lg" }),
        "h-11 gap-2 px-5",
      )}
    >
      <span>Ücretsiz Restoranını Oluştur</span>
      <ArrowRight className="size-4" />
    </Link>
  );
}

async function HeroPrimaryCta() {
  const session = await getSafeSession();
  if (session) {
    return (
      <Link
        href="/dashboard"
        className={cn(
          buttonVariants({ variant: "default", size: "lg" }),
          "h-11 gap-2 px-5",
        )}
      >
        <span>Panele Git</span>
        <ArrowRight className="size-4" />
      </Link>
    );
  }
  return <GuestHeroPrimaryCta />;
}

function GuestFreePlanCta() {
  return (
    <Link
      href="/login"
      className={cn(buttonVariants({ variant: "default" }), "w-full")}
    >
      Ücretsiz Başla
    </Link>
  );
}

async function FreePlanCta() {
  const session = await getSafeSession();
  if (session) {
    return (
      <Link
        href="/dashboard"
        className={cn(buttonVariants({ variant: "default" }), "w-full")}
      >
        Panele Git
      </Link>
    );
  }
  return <GuestFreePlanCta />;
}

function GuestFooterCta() {
  return (
    <Link
      href="/login"
      className={cn(
        buttonVariants({ variant: "outline", size: "lg" }),
        "h-11 gap-2 border border-transparent bg-background px-6 text-foreground shadow-none hover:bg-background/90",
      )}
    >
      <span>Ücretsiz Başla</span>
      <ArrowRight className="size-4" />
    </Link>
  );
}

async function FooterCta() {
  const session = await getSafeSession();
  if (session) {
    return (
      <Link
        href="/dashboard"
        className={cn(
          buttonVariants({ variant: "outline", size: "lg" }),
          "h-11 gap-2 border border-transparent bg-background px-6 text-foreground shadow-none hover:bg-background/90",
        )}
      >
        <span>Panele Git</span>
        <ArrowRight className="size-4" />
      </Link>
    );
  }
  return <GuestFooterCta />;
}

export default function HomePage() {
  const rawDemoSlug = process.env.NEXT_PUBLIC_DEMO_QR_SLUG?.trim();
  const demoSlug = rawDemoSlug && rawDemoSlug.length > 0 ? rawDemoSlug : null;

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <MarketingNavbar
        actionsSlot={
          <Suspense fallback={<GuestNavbarActions />}>
            <NavbarActions />
          </Suspense>
        }
      />

      <main className="flex-1">
        <MarketingHero
          demoSlug={demoSlug}
          primaryCtaSlot={
            <Suspense fallback={<GuestHeroPrimaryCta />}>
              <HeroPrimaryCta />
            </Suspense>
          }
        />

        <MarketingSocialProof />

        <MarketingPreview />

        <MarketingFeatures />

        <MarketingHowItWorks />

        <MarketingTestimonials />

        <MarketingPricing
          freePlanCtaSlot={
            <Suspense fallback={<GuestFreePlanCta />}>
              <FreePlanCta />
            </Suspense>
          }
        />

        <MarketingFaq />
      </main>

      <MarketingFooter
        ctaSlot={
          <Suspense fallback={<GuestFooterCta />}>
            <FooterCta />
          </Suspense>
        }
      />
    </div>
  );
}
