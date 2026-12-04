import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";

interface MarketingPricingProps {
  freePlanCtaSlot: React.ReactNode;
}

const FREE_FEATURES = [
  "1 restoran (kalıcı ücretsiz)",
  "Sınırsız menü, kategori ve ürün",
  "TGK 14 zorunlu alerjen ve filtreleme",
  "Baskıya hazır A6 & Masa Çadırı PDF",
  "Aylık 3 AI menü aktarma",
  "Toplu fiyat güncelleme ve önizleme",
] as const;

const PRO_FEATURES = [
  "5 restorana kadar çoklu şube geçişi",
  "Ücretsiz plandaki tüm özellikler",
  "Aylık 30 AI menü aktarma",
  "Öncelikli e-posta ve teknik destek",
] as const;

const ENTERPRISE_FEATURES = [
  "50 restorana kadar zincir yönetimi",
  "Tek merkezden şube ve menü operasyonu",
  "Aylık 200 AI menü aktarma",
  "Özel kurulum ve hesap desteği",
] as const;

export function MarketingPricing({ freePlanCtaSlot }: MarketingPricingProps) {
  return (
    <section
      id="fiyatlandirma"
      className="scroll-mt-20 border-t border-border py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Şeffaf plan karşılaştırması
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            İlk restoranınız için hiçbir ücret ödemeden başlayın; işletmeniz
            büyüdükçe çoklu şube planlarına geçin.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Ücretsiz Plan */}
          <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  Ücretsiz Plan
                </h3>
                <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">
                  Aktif
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Tek şubeli restoran, kafe ve işletmeler için eksiksiz dijital QR
                menü.
              </p>

              <div className="mt-6 flex items-baseline gap-1.5">
                <span className="text-3xl font-semibold tracking-tight tabular-nums text-foreground">
                  0 ₺
                </span>
                <span className="text-sm text-muted-foreground">/ ay</span>
              </div>

              <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm text-foreground">
                {FREE_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                    <span className="tabular-nums">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">{freePlanCtaSlot}</div>
          </div>

          {/* Pro Plan */}
          <div className="flex flex-col justify-between rounded-lg border border-foreground bg-card p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  Pro Plan
                </h3>
                <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs font-medium text-foreground">
                  Çoklu Şube İçin
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Birden fazla şubeye sahip büyüyen restoranlar ve markalar için.
              </p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  Yakında
                </span>
              </div>

              <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm text-foreground">
                {PRO_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span className="tabular-nums">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Button
                type="button"
                variant="outline"
                disabled
                className="w-full shadow-none"
              >
                Yakında
              </Button>
            </div>
          </div>

          {/* Kurumsal Plan */}
          <div className="flex flex-col justify-between rounded-lg border border-border bg-card p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  Kurumsal Plan
                </h3>
                <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  Yakında
                </span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Zincir restoranlar ve yüksek hacimli işletme grupları için.
              </p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  Yakında
                </span>
              </div>

              <ul className="mt-6 space-y-3 border-t border-border pt-6 text-sm text-foreground">
                {ENTERPRISE_FEATURES.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <span className="tabular-nums">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Button
                type="button"
                variant="outline"
                disabled
                className="w-full shadow-none"
              >
                Yakında
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
