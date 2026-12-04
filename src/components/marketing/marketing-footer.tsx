import Link from "next/link";
import { QrCode } from "lucide-react";
import { tr } from "@/lib/i18n/tr";

interface MarketingFooterProps {
  ctaSlot: React.ReactNode;
}

const FOOTER_LINKS = [
  { href: "#ozellikler", label: "Özellikler" },
  { href: "#nasil-calisir", label: "Nasıl Çalışır" },
  { href: "#fiyatlandirma", label: "Fiyatlandırma" },
  { href: "#sss", label: "SSS" },
] as const;

export function MarketingFooter({ ctaSlot }: MarketingFooterProps) {
  return (
    <footer>
      <section className="border-y border-border bg-muted/40 py-14 sm:py-16">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Menünüzü bugün dijitale taşıyın
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
              1 restoran için kalıcı ücretsiz planla dakikalar içinde QR
              menünüzü yayınlayın ve baskıya hazır masa kartınızı indirin.
            </p>
          </div>
          <div className="shrink-0">{ctaSlot}</div>
        </div>
      </section>

      <div className="bg-background py-10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-1.5">
              <Link
                href="/"
                className="inline-flex items-center gap-2 font-semibold tracking-tight text-foreground"
              >
                <span className="flex size-7 items-center justify-center rounded-md border border-border bg-primary text-primary-foreground">
                  <QrCode className="size-3.5" />
                </span>
                <span>{tr.common.appName}</span>
              </Link>
              <p className="text-xs text-muted-foreground">
                Restoranlar için modern yönetim paneli ve dijital QR menü
                platformu.
              </p>
            </div>

            <nav
              aria-label="Alt bilgi bağlantıları"
              className="flex flex-wrap items-center gap-x-6 gap-y-2"
            >
              {FOOTER_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="border-t border-border pt-6 text-xs tabular-nums text-muted-foreground">
            © 2026 {tr.common.appName}. Tüm hakları saklıdır.
          </div>
        </div>
      </div>
    </footer>
  );
}
