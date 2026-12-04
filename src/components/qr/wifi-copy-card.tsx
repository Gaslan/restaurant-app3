"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, Wifi } from "lucide-react";
import { toast } from "sonner";
import type { PublicRestaurantDto } from "@/application/services/public-qr.service";
import type { LocaleCode } from "@/core/domain";
import { getQrDictionary } from "@/lib/i18n/qr-locales";

interface WifiCopyCardProps {
  wifi?: PublicRestaurantDto["wifi"];
  locale?: LocaleCode;
}

export function WifiCopyCard({ wifi, locale = "tr" }: WifiCopyCardProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);
  const dict = getQrDictionary(locale);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  if (!wifi || !wifi.ssid.trim()) {
    return null;
  }

  const password = wifi.password;

  async function handleCopyPassword() {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      toast.success(dict.wifiCopied);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, 2000);
    } catch {
      toast.error(dict.wifiCopyError);
    }
  }

  return (
    <div
      className="rounded-xl border p-3.5"
      style={{
        borderColor: "var(--brand-border, var(--border))",
        backgroundColor: "var(--brand-surface, var(--card))",
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-lg border"
            style={{
              borderColor: "var(--brand-border, var(--border))",
              backgroundColor: "var(--brand-surface-subtle, var(--muted))",
              color: "var(--brand-accent, var(--foreground))",
            }}
          >
            <Wifi className="size-4" />
          </div>
          <div className="min-w-0">
            <p
              className="text-xs font-medium"
              style={{ color: "var(--brand-muted-fg, var(--muted-foreground))" }}
            >
              {dict.wifiTitle}
            </p>
            <p dir="ltr" className="truncate text-sm font-semibold tracking-tight">
              {wifi.ssid}
            </p>
          </div>
        </div>

        {!password ? (
          <span
            className="shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium"
            style={{
              borderColor: "var(--brand-border, var(--border))",
              backgroundColor: "var(--brand-surface-subtle, var(--muted))",
              color: "var(--brand-muted-fg, var(--muted-foreground))",
            }}
          >
            {dict.wifiOpenNetwork}
          </span>
        ) : null}
      </div>

      {password ? (
        <div
          className="mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
          style={{
            borderColor: "var(--brand-border, var(--border))",
            backgroundColor: "var(--brand-surface-subtle, var(--muted))",
          }}
        >
          <div className="min-w-0 flex-1">
            <span
              className="me-2 text-xs font-medium"
              style={{ color: "var(--brand-muted-fg, var(--muted-foreground))" }}
            >
              {dict.wifiPasswordLabel}:
            </span>
            <span dir="ltr" className="break-all font-mono text-sm font-medium">
              {showPassword ? password : "••••••••"}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? dict.hidePassword : dict.showPassword}
              className="inline-flex size-8 items-center justify-center rounded-md border transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:outline-none"
              style={{
                borderColor: "var(--brand-border, var(--border))",
                backgroundColor: "var(--brand-surface, var(--card))",
              }}
            >
              {showPassword ? (
                <EyeOff className="size-3.5" />
              ) : (
                <Eye className="size-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyPassword}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
              style={{
                borderColor: "var(--brand-primary, var(--border))",
                backgroundColor: "var(--brand-primary, var(--primary))",
                color: "var(--brand-on-primary, var(--primary-foreground))",
              }}
            >
              {copied ? (
                <Check className="size-3.5 shrink-0" />
              ) : (
                <Copy className="size-3.5 shrink-0" />
              )}
              <span>{dict.wifiCopyButton}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
