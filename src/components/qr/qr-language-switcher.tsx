"use client";

import { usePathname, useRouter } from "next/navigation";
import { Check, ChevronDown, Globe } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SUPPORTED_LOCALES,
  type LocaleCode,
  type TextDirection,
} from "@/core/domain";
import { buildQrHref, getQrDictionary } from "@/lib/i18n/qr-locales";
import { cn } from "@/lib/utils";

interface QrLanguageSwitcherProps {
  activeLocale: LocaleCode;
  enabledLocales: readonly LocaleCode[];
  dir: TextDirection;
}

export function QrLanguageSwitcher({
  activeLocale,
  enabledLocales,
  dir,
}: QrLanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  if (enabledLocales.length <= 1) {
    return null;
  }

  const dict = getQrDictionary(activeLocale);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={dict.languageLabel}
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-semibold uppercase transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:outline-none"
        style={{
          borderColor: "var(--brand-border, var(--border))",
          backgroundColor: "var(--brand-surface, var(--card))",
          color: "var(--brand-fg, var(--foreground))",
        }}
      >
        <Globe className="size-3.5 shrink-0" />
        <span>{activeLocale.toUpperCase()}</span>
        <ChevronDown className="size-3 shrink-0 opacity-70" />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        dir={dir}
        className="min-w-44 rounded-lg border border-border bg-card p-1 text-card-foreground ring-0 shadow-none"
      >
        {enabledLocales.map((code) => {
          const meta = SUPPORTED_LOCALES[code];
          const isSelected = code === activeLocale;

          return (
            <DropdownMenuItem
              key={code}
              onClick={() => {
                if (code === activeLocale) return;
                router.push(buildQrHref(pathname, code));
              }}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-2 text-xs",
                isSelected ? "bg-muted font-semibold" : "font-medium",
              )}
            >
              <span className="flex items-center gap-2">
                <span>{meta.nativeLabel}</span>
                <span className="font-mono text-[10px] uppercase text-muted-foreground">
                  {meta.code}
                </span>
              </span>
              {isSelected ? <Check className="size-3.5 shrink-0" /> : null}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
