"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { ExternalLink, Navigation } from "lucide-react";
import { sanitizeHexColor } from "@/components/qr/qr-brand-provider";
import type { LocaleCode } from "@/core/domain";
import { getQrDictionary } from "@/lib/i18n/qr-locales";

export interface PublicLocationMapProps {
  latitude: number;
  longitude: number;
  restaurantName: string;
  primaryColor?: string;
  accentColor?: string;
  locale?: LocaleCode;
}

function createStaticPinIcon(
  primaryColor: string,
  accentColor: string,
): L.DivIcon {
  const safePrimary = sanitizeHexColor(primaryColor, "#18181b");
  const safeAccent = sanitizeHexColor(accentColor, "#d97706");

  return L.divIcon({
    className: "public-restaurant-map-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:36px;height:44px;filter:drop-shadow(0 4px 8px rgba(0,0,0,0.28));">
      <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" fill="none">
        <path d="M18 2C9.163 2 2 9.163 2 18C2 29.4 16.05 40.76 16.648 41.238C17.438 41.87 18.562 41.87 19.352 41.238C19.95 40.76 34 29.4 34 18C34 9.163 26.837 2 18 2Z" fill="${safePrimary}" stroke="#ffffff" stroke-width="2.5"/>
        <circle cx="18" cy="18" r="6" fill="${safeAccent}" stroke="#ffffff" stroke-width="2"/>
      </svg>
    </div>`,
    iconSize: [36, 44],
    iconAnchor: [18, 42],
  });
}

export function PublicLocationMapInner({
  latitude,
  longitude,
  restaurantName,
  primaryColor = "#18181b",
  accentColor = "#d97706",
  locale = "tr",
}: PublicLocationMapProps) {
  const dict = getQrDictionary(locale);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = L.map(container, {
      center: [latitude, longitude],
      zoom: 16,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([latitude, longitude], {
      icon: createStaticPinIcon(primaryColor, accentColor),
      draggable: false,
      keyboard: false,
      title: restaurantName,
    }).addTo(map);

    const tooltipElement = document.createElement("span");
    tooltipElement.textContent = restaurantName;
    marker.bindTooltip(tooltipElement, {
      direction: "top",
      offset: [0, -38],
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(container);

    const frameId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      map.remove();
    };
  }, [latitude, longitude, restaurantName, primaryColor, accentColor]);

  const googleDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
  const openStreetMapUrl = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;

  return (
    <div className="space-y-2.5">
      <div
        ref={containerRef}
        aria-label={`${restaurantName} harita konumu`}
        className="relative isolate z-0 h-52 w-full overflow-hidden rounded-xl border border-border bg-muted/40 sm:h-60"
      />

      <div className="flex flex-wrap items-center gap-2">
        <a
          href={googleDirectionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:flex-none"
          style={{
            backgroundColor: "var(--brand-primary, #18181b)",
            color: "var(--brand-on-primary, #ffffff)",
          }}
        >
          <Navigation className="size-4 shrink-0" />
          <span>{dict.getDirections}</span>
        </a>

        <a
          href={openStreetMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors hover:opacity-80 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          style={{
            borderColor: "var(--brand-border, rgba(24,24,27,0.12))",
            color: "var(--brand-fg, #18181b)",
            backgroundColor: "var(--brand-surface-subtle, rgba(24,24,27,0.035))",
          }}
        >
          <span>{dict.openInOsm}</span>
          <ExternalLink className="size-3.5 shrink-0 rtl:-scale-x-100" />
        </a>
      </div>
    </div>
  );
}
