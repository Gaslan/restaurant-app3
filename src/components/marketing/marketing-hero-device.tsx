"use client";

import { useState } from "react";
import {
  Coffee,
  Croissant,
  Flame,
  Printer,
  ShieldCheck,
  Utensils,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

type DeviceCategoryId = "kahvalti" | "ana-yemek" | "tatli-kahve";

interface DeviceMenuItem {
  id: string;
  name: string;
  description: string;
  price: string;
  badge: string;
  tone: "primary" | "amber" | "emerald";
  icon: React.ComponentType<{ className?: string }>;
}

const DEVICE_CATEGORIES: readonly {
  id: DeviceCategoryId;
  label: string;
  items: readonly DeviceMenuItem[];
}[] = [
  {
    id: "tatli-kahve",
    label: "Tatlı & Kahve",
    items: [
      {
        id: "san-sebastian",
        name: "San Sebastian Cheesecake",
        description: "Belçika çikolatalı sıcak sos ile",
        price: "215,00 ₺",
        badge: "Süt · Yumurta",
        tone: "amber",
        icon: Croissant,
      },
      {
        id: "flat-white",
        name: "Flat White",
        description: "Çift shot espresso, kadifemsi süt",
        price: "125,00 ₺",
        badge: "Süt",
        tone: "primary",
        icon: Coffee,
      },
      {
        id: "bademli-kruvasan",
        name: "Bademli Kruvasan",
        description: "Tereyağlı katmanlı taze hamur",
        price: "145,00 ₺",
        badge: "Gluten · Badem",
        tone: "emerald",
        icon: Croissant,
      },
    ],
  },
  {
    id: "kahvalti",
    label: "Kahvaltı",
    items: [
      {
        id: "avokado-tost",
        name: "Ekşi Mayalı Avokado Tost",
        description: "Poşe yumurta ve çeri domates",
        price: "260,00 ₺",
        badge: "Vejetaryen",
        tone: "emerald",
        icon: Utensils,
      },
      {
        id: "serpme-kahvalti",
        name: "Galata Serpme (2 Kişilik)",
        description: "Artizan peynirler, bal & kaymak",
        price: "890,00 ₺",
        badge: "Süt · Gluten",
        tone: "primary",
        icon: Utensils,
      },
      {
        id: "menemen",
        name: "Odun Ateşinde Menemen",
        description: "Köy biberi ve eski kaşar ile",
        price: "210,00 ₺",
        badge: "Yumurta",
        tone: "amber",
        icon: Flame,
      },
    ],
  },
  {
    id: "ana-yemek",
    label: "Ana Yemek",
    items: [
      {
        id: "antrikot",
        name: "Izgara Dana Antrikot",
        description: "Trüflü patates püresi eşliğinde",
        price: "640,00 ₺",
        badge: "Süt",
        tone: "primary",
        icon: Flame,
      },
      {
        id: "somon-bowl",
        name: "Fırınlanmış Somon Bowl",
        description: "Kinoa, edamame ve avokado",
        price: "485,00 ₺",
        badge: "Balık · Susam",
        tone: "emerald",
        icon: Utensils,
      },
      {
        id: "truf-makarna",
        name: "El Yapımı Tagliatelle",
        description: "Kremalı mantar ve parmesan",
        price: "390,00 ₺",
        badge: "Gluten · Süt",
        tone: "amber",
        icon: Utensils,
      },
    ],
  },
];

const TONE_CLASS: Record<DeviceMenuItem["tone"], string> = {
  primary: "bg-primary/10 text-primary border-primary/25",
  amber: "bg-amber-500/15 text-amber-600 border-amber-500/25",
  emerald: "bg-emerald-500/15 text-emerald-600 border-emerald-500/25",
};

export function MarketingHeroDevice() {
  const [activeCat, setActiveCat] = useState<DeviceCategoryId>("tatli-kahve");
  const [soldOutIds, setSoldOutIds] = useState<Record<string, boolean>>({});
  const [lastSyncNote, setLastSyncNote] = useState(false);

  const currentCategory =
    DEVICE_CATEGORIES.find((cat) => cat.id === activeCat) ??
    DEVICE_CATEGORIES[0];
  const targetItem = currentCategory.items[0];
  const isTargetSoldOut = Boolean(soldOutIds[targetItem.id]);

  function toggleTargetSoldOut() {
    setSoldOutIds((prev) => ({
      ...prev,
      [targetItem.id]: !prev[targetItem.id],
    }));
    setLastSyncNote(true);
  }

  return (
    <div className="mx-auto w-full max-w-[360px] space-y-3">
      {/* Akıllı Telefon Çerçevesi */}
      <div className="overflow-hidden rounded-[2rem] border-[6px] border-foreground bg-background">
        {/* Status Bar */}
        <div className="flex items-center justify-between bg-primary px-5 pt-2.5 pb-1 text-[11px] font-medium tabular-nums text-primary-foreground">
          <span>09:41</span>
          <span className="h-3 w-16 rounded-full bg-foreground/90" />
          <span>5G · %100</span>
        </div>

        {/* Restoran Başlık Bandı */}
        <div className="border-b border-border bg-primary px-4 pt-2 pb-3.5 text-primary-foreground">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight">
                Galata Roastery &amp; Kitchen
              </p>
              <p className="text-[11px] opacity-85">
                Beyoğlu, İstanbul · <span className="tabular-nums">08:00 – 23:30</span>
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-background px-2 py-0.5 text-[10px] font-medium text-emerald-600">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              Açık
            </span>
          </div>
        </div>

        {/* Kategori Sekmeleri */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border bg-muted/40 px-3 py-2 no-scrollbar">
          {DEVICE_CATEGORIES.map((category) => {
            const selected = category.id === activeCat;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setActiveCat(category.id)}
                className={cn(
                  "shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  selected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        {/* Ürün Listesi */}
        <div className="divide-y divide-border bg-card">
          {currentCategory.items.map((item) => {
            const Icon = item.icon;
            const soldOut = Boolean(soldOutIds[item.id]);
            return (
              <div
                key={item.id}
                className={cn(
                  "flex items-start gap-3 px-3.5 py-3 transition-opacity",
                  soldOut && "opacity-55",
                )}
              >
                <div
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-md border",
                    TONE_CLASS[item.tone],
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {item.name}
                    </p>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-foreground">
                      {item.price}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {item.description}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {item.badge}
                    </span>
                    {soldOut ? (
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600">
                        Tükendi
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Canlı Panel Senkronizasyon Kartı */}
      <div className="rounded-xl border border-border bg-card p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Zap className="size-3.5 text-primary" />
            <span>Canlı Panel Kontrolü</span>
          </div>
          {lastSyncNote ? (
            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium tabular-nums text-emerald-600">
              QR menüde güncellendi · 0,2 sn
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground">
              Tıklayıp deneyin
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTargetSoldOut}
          aria-pressed={isTargetSoldOut}
          className="mt-2.5 flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2 text-left text-xs transition-colors hover:bg-muted"
        >
          <span className="truncate font-medium text-foreground">
            {targetItem.name}
          </span>
          <span
            className={cn(
              "shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold",
              isTargetSoldOut
                ? "bg-amber-500/15 text-amber-600"
                : "bg-emerald-500/15 text-emerald-600",
            )}
          >
            {isTargetSoldOut ? "Müsait Yap" : "Tükendi Yap"}
          </span>
        </button>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5 tabular-nums">
            <ShieldCheck className="size-3 text-emerald-600" />
            TGK 14 Uyumlu
          </span>
          <span className="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-0.5">
            <Printer className="size-3 text-primary" />
            A6 PDF Hazır
          </span>
        </div>
      </div>
    </div>
  );
}
