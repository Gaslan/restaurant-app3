import { CheckCircle2, ExternalLink, ArrowDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MarketingPreview } from "./marketing-preview";

interface MarketingHeroProps {
  primaryCtaSlot: React.ReactNode;
  demoSlug: string | null;
}

const TRUST_ITEMS = [
  "Kredi kartı gerekmez",
  "1 restoran kalıcı ücretsiz",
  "Anlık fiyat güncelleme",
] as const;

export function MarketingHero({
  primaryCtaSlot,
  demoSlug,
}: MarketingHeroProps) {
  return (
    <section className="py-12 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center rounded-md border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            Restoran, Kafe ve İşletmeler İçin Yeni Nesil QR Menü
          </div>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Kağıt menünüzü dakikalar içinde canlı QR menüye dönüştürün.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            AI ile menü fotoğrafından saniyeler içinde ürün çıkarın, toplu
            fiyatları tek tıkla güncelleyin, TGK 14 alerjen filtresi ve baskıya
            hazır A6 veya masa çadırı PDF çıktısıyla hemen yayınlayın.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {primaryCtaSlot}

            {demoSlug ? (
              <a
                href={`/qr/${encodeURIComponent(demoSlug)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 gap-2 px-5 shadow-none",
                )}
              >
                <span>Canlı Demo Menüyü Aç</span>
                <ExternalLink className="size-4" />
              </a>
            ) : (
              <a
                href="#canli-onizleme"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-11 gap-2 px-5 shadow-none",
                )}
              >
                <span>Önizlemeyi İncele</span>
                <ArrowDown className="size-4" />
              </a>
            )}
          </div>

          <ul className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-muted-foreground sm:text-sm">
            {TRUST_ITEMS.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                <span className="tabular-nums">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 sm:mt-12">
          <MarketingPreview />
        </div>
      </div>
    </section>
  );
}
