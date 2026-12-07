import type { CSSProperties, ReactNode } from "react";
import {
  DEFAULT_RESTAURANT_BRANDING,
  type LocaleCode,
  type RestaurantBranding,
  type TextDirection,
} from "@/core/domain";
import { cn } from "@/lib/utils";

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function sanitizeHexColor(
  value: string | undefined,
  fallback: string,
): string {
  if (typeof value === "string" && HEX_COLOR_PATTERN.test(value.trim())) {
    return value.trim().toLowerCase();
  }
  return fallback;
}

function toLinearChannel(channel255: number): number {
  const sRgb = channel255 / 255;
  return sRgb <= 0.03928 ? sRgb / 12.92 : ((sRgb + 0.055) / 1.055) ** 2.4;
}

export function getRelativeLuminance(hex: string): number {
  const safeHex = sanitizeHexColor(hex, "#ffffff");
  const r = Number.parseInt(safeHex.slice(1, 3), 16);
  const g = Number.parseInt(safeHex.slice(3, 5), 16);
  const b = Number.parseInt(safeHex.slice(5, 7), 16);

  return (
    0.2126 * toLinearChannel(r) +
    0.7152 * toLinearChannel(g) +
    0.0722 * toLinearChannel(b)
  );
}

export function getContrastTextColor(hex: string): "#18181b" | "#ffffff" {
  return getRelativeLuminance(hex) > 0.36 ? "#18181b" : "#ffffff";
}

export function getRestaurantInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "R";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

export function buildBrandCssVariables(
  branding: RestaurantBranding,
  options?: { isFullscreenPhoto?: boolean },
): CSSProperties {
  const primary = sanitizeHexColor(
    branding.primaryColor,
    DEFAULT_RESTAURANT_BRANDING.primaryColor,
  );
  const accent = sanitizeHexColor(
    branding.accentColor,
    DEFAULT_RESTAURANT_BRANDING.accentColor,
  );
  const background = sanitizeHexColor(
    branding.backgroundColor,
    DEFAULT_RESTAURANT_BRANDING.backgroundColor,
  );

  const isFullscreenPhoto = options?.isFullscreenPhoto === true;
  const isDarkBg = getRelativeLuminance(background) < 0.36;

  return {
    "--brand-primary": primary,
    "--brand-accent": accent,
    "--brand-bg": background,
    "--brand-on-primary": getContrastTextColor(primary),
    "--brand-on-accent": getContrastTextColor(accent),
    "--brand-fg": isFullscreenPhoto
      ? "#fafafa"
      : isDarkBg
        ? "#fafafa"
        : "#18181b",
    "--brand-muted-fg": isFullscreenPhoto
      ? "rgba(250, 250, 250, 0.78)"
      : isDarkBg
        ? "#a1a1aa"
        : "#52525b",
    "--brand-surface": isFullscreenPhoto
      ? "rgba(18, 18, 22, 0.68)"
      : isDarkBg
        ? "rgba(255, 255, 255, 0.06)"
        : "rgba(255, 255, 255, 0.94)",
    "--brand-surface-hover": isFullscreenPhoto
      ? "rgba(18, 18, 22, 0.8)"
      : isDarkBg
        ? "rgba(255, 255, 255, 0.095)"
        : "rgba(24, 24, 27, 0.03)",
    "--brand-surface-subtle": isFullscreenPhoto
      ? "rgba(255, 255, 255, 0.08)"
      : isDarkBg
        ? "rgba(255, 255, 255, 0.04)"
        : "rgba(24, 24, 27, 0.035)",
    "--brand-border": isFullscreenPhoto
      ? "rgba(255, 255, 255, 0.2)"
      : isDarkBg
        ? "rgba(255, 255, 255, 0.14)"
        : "rgba(24, 24, 27, 0.1)",
  } as CSSProperties;
}

interface QrBrandProviderProps {
  branding: RestaurantBranding;
  dir?: TextDirection;
  lang?: LocaleCode;
  isFullscreenPhoto?: boolean;
  className?: string;
  children: ReactNode;
}

export function QrBrandProvider({
  branding,
  dir = "ltr",
  lang = "tr",
  isFullscreenPhoto = false,
  className,
  children,
}: QrBrandProviderProps) {
  const style = buildBrandCssVariables(branding, { isFullscreenPhoto });

  return (
    <div
      dir={dir}
      lang={lang}
      style={style}
      className={cn(
        "min-h-dvh text-[var(--brand-fg)] antialiased selection:bg-[var(--brand-accent)] selection:text-[var(--brand-on-accent)]",
        isFullscreenPhoto ? "bg-transparent" : "bg-[var(--brand-bg)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
