import Link from "next/link";
import { QrCode } from "lucide-react";
import { tr } from "@/lib/i18n/tr";
import {
  MarketingMobileNav,
  type NavLinkItem,
} from "./marketing-mobile-nav";

const NAV_LINKS: readonly NavLinkItem[] = [
  { href: "#ozellikler", label: "Özellikler" },
  { href: "#nasil-calisir", label: "Nasıl Çalışır" },
  { href: "#fiyatlandirma", label: "Fiyatlandırma" },
  { href: "#sss", label: "SSS" },
];

interface MarketingNavbarProps {
  actionsSlot: React.ReactNode;
}

export function MarketingNavbar({ actionsSlot }: MarketingNavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex shrink-0 items-center gap-2.5 font-semibold tracking-tight text-foreground"
        >
          <span className="flex size-8 items-center justify-center rounded-md border border-border bg-primary text-primary-foreground">
            <QrCode className="size-4" />
          </span>
          <span>{tr.common.appName}</span>
        </Link>

        <nav
          aria-label="Ana gezinti"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">{actionsSlot}</div>

        <MarketingMobileNav links={NAV_LINKS} actionsSlot={actionsSlot} />
      </div>
    </header>
  );
}
