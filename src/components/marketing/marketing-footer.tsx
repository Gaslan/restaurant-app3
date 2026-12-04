import Link from "next/link";
import { QrCode } from "lucide-react";
import { tr } from "@/lib/i18n/tr";

interface MarketingFooterProps {
  ctaSlot: React.ReactNode;
}

const PRODUCT_LINKS = [
  { href: "#ozellikler", label: "Özellikler" },
  { href: "#canli-onizleme", label: "Canlı Önizleme" },
  { href: "#nasil-calisir", label: "Nasıl Çalışır" },
  { href: "#fiyatlandirma", label: "Fiyatlandırma" },
] as const;

const USE_CASES = [
  "Restoran & Bistro",
  "Kafe & Kahve Dükkanı",
  "Pastane & Fırın",
  "Çok Şubeli Markalar",
] as const;

export function MarketingFooter({ ctaSlot }: MarketingFooterProps) {
  return (
    <footer>
      {/* Yüksek Kontrastlı Kapanış CTA Kartı */}
      <section className="border-t border-border bg-background py-14 sm:py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-primary p-8 text-primary-foreground sm:p-12 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Menünüzü bugün dijitale taşıyın
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-primary-foreground/85 sm:text-base">
                1.200&apos;den fazla işletme gibi siz de baskı maliyetini
                sıfırlayın. 1 restoran için kalıcı ücretsiz planla hemen
                başlayın, dakikalar içinde masa kartınızı indirin.
              </p>
            </div>
            <div className="shrink-0">{ctaSlot}</div>
          </div>
        </div>
      </section>

      {/* Çok Sütunlu Alt Bilgi */}
      <div className="border-t border-border bg-muted/30 py-12">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <Link
                href="/"
                className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
              >
                <span className="flex size-8 items-center justify-center rounded-md border border-border bg-primary text-primary-foreground">
                  <QrCode className="size-4" />
                </span>
                <span>{tr.common.appName}</span>
              </Link>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Restoranlar, kafeler ve çok şubeli işletmeler için AI destekli
                dijital QR menü, toplu fiyat yönetimi ve baskıya hazır masa
                kartı platformu.
              </p>
            </div>

            <div className="space-y-3 lg:col-span-3">
              <p className="text-xs font-semibold tracking-wide text-foreground">
                Ürün
              </p>
              <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 lg:col-span-2">
              <p className="text-xs font-semibold tracking-wide text-foreground">
                Kullanım Alanları
              </p>
              <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
                {USE_CASES.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-3 lg:col-span-2">
              <p className="text-xs font-semibold tracking-wide text-foreground">
                Başlangıç
              </p>
              <ul className="space-y-2 text-xs text-muted-foreground sm:text-sm">
                <li>
                  <Link
                    href="/login"
                    className="transition-colors hover:text-foreground"
                  >
                    Ücretsiz Başla
                  </Link>
                </li>
                <li>
                  <Link
                    href="/login"
                    className="transition-colors hover:text-foreground"
                  >
                    Giriş Yap
                  </Link>
                </li>
                <li>
                  <a
                    href="#yorumlar"
                    className="transition-colors hover:text-foreground"
                  >
                    Müşteri Yorumları
                  </a>
                </li>
                <li>
                  <a
                    href="#sss"
                    className="transition-colors hover:text-foreground"
                  >
                    Sıkça Sorulanlar
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col justify-between gap-2 border-t border-border pt-6 text-xs tabular-nums text-muted-foreground sm:flex-row sm:items-center">
            <span>© 2026 {tr.common.appName}. Tüm hakları saklıdır.</span>
            <span>Türkiye için TGK 14 Alerjen Uyumlu QR Menü Altyapısı</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
