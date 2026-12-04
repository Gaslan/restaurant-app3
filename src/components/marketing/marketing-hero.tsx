import { ArrowDown, CheckCircle2, ExternalLink, Star } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MarketingHeroDevice } from "./marketing-hero-device";

interface MarketingHeroProps {
  primaryCtaSlot: React.ReactNode;
  demoSlug: string | null;
}

const TRUST_ITEMS = [
  "Kredi kartı gerekmez",
  "1 restoran kalıcı ücretsiz",
  "%0 komisyon · Anında yayında",
] as const;

const AVATAR_MONOGRAMS = [
  { code: "GR", style: "bg-primary/10 text-primary" },
  { code: "MF", style: "bg-emerald-500/15 text-emerald-600" },
  { code: "AM", style: "bg-amber-500/15 text-amber-600" },
  { code: "NB", style: "bg-muted text-foreground" },
] as const;

export function MarketingHero({
  primaryCtaSlot,
  demoSlug,
}: MarketingHeroProps) {
  return (
    <section className="bg-background py-12 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Sol Sütun — Değer Önermesi ve Güven Kanıtı */}
          <div className="min-w-0 lg:col-span-7">
            <div className="inline-flex flex-wrap items-center gap-3 rounded-full border border-border bg-muted/40 py-1 pr-3.5 pl-1.5">
              <div className="flex -space-x-2">
                {AVATAR_MONOGRAMS.map((item) => (
                  <span
                    key={item.code}
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full border-2 border-background text-[10px] font-semibold",
                      item.style,
                    )}
                  >
                    {item.code}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, index) => (
                  <Star
                    key={index}
                    className="size-3.5 fill-amber-500 text-amber-500"
                  />
                ))}
              </div>
              <span className="text-xs font-medium tabular-nums text-foreground">
                4,9 / 5 · 1.200+ işletmenin tercihi
              </span>
            </div>

            <h1 className="mt-6 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl sm:leading-[1.1]">
              Kağıt menünüzü dakikalar içinde{" "}
              <span className="text-primary">canlı QR menüye</span>{" "}
              dönüştürün.
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              AI ile menü fotoğrafından saniyeler içinde ürün çıkarın, toplu
              fiyatları tek tıkla güncelleyin, TGK 14 alerjen filtresi ve
              baskıya hazır A6 veya masa çadırı PDF çıktısıyla hemen yayınlayın.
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
                  <span>Canlı Önizlemeyi Dene</span>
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

          {/* Sağ Sütun — Etkileşimli Telefon & Panel Önizlemesi */}
          <div className="min-w-0 lg:col-span-5">
            <MarketingHeroDevice />
          </div>
        </div>
      </div>
    </section>
  );
}
