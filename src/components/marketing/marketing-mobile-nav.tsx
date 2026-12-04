"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface NavLinkItem {
  href: string;
  label: string;
}

interface MarketingMobileNavProps {
  links: readonly NavLinkItem[];
  actionsSlot: React.ReactNode;
}

export function MarketingMobileNav({
  links,
  actionsSlot,
}: MarketingMobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-expanded={open}
        aria-controls="marketing-mobile-menu"
        aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </Button>

      {open ? (
        <div
          id="marketing-mobile-menu"
          className="absolute inset-x-0 top-16 z-40 border-b border-border bg-background px-4 py-4"
        >
          <nav
            aria-label="Mobil gezinti"
            className="flex flex-col divide-y divide-border"
          >
            {links.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="py-3 text-sm font-medium text-foreground transition-colors hover:text-muted-foreground"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div
            className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3"
            onClick={() => setOpen(false)}
          >
            {actionsSlot}
          </div>
        </div>
      ) : null}
    </div>
  );
}
