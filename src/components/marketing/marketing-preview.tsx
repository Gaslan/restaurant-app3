"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Printer,
  Search,
  SlidersHorizontal,
  Sparkles,
  Smartphone,
  TrendingUp,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewTabId = "qr-menu" | "ai-import" | "bulk-pdf";

interface PreviewTab {
  id: PreviewTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PREVIEW_TABS: readonly PreviewTab[] = [
  { id: "qr-menu", label: "Mobil QR Menü", icon: Smartphone },
  { id: "ai-import", label: "AI Menü Aktarma", icon: Sparkles },
  { id: "bulk-pdf", label: "Toplu Fiyat & PDF", icon: Printer },
];

const SAMPLE_QR_ITEMS = [
  {
    name: "Ekşi Mayalı Avokado Tost",
    description: "Poşe yumurta, çeri domates, çörek otu ve roka eşliğinde",
    price: "245,00 ₺",
    tags: ["Vejetaryen"],
    soldOut: false,
  },
  {
    name: "Klasik San Sebastian Cheesecake",
    description: "Günlük taze pişirim, sıcak Belçika çikolatası sosu ile",
    price: "195,00 ₺",
    tags: ["Süt", "Yumurta"],
    soldOut: false,
  },
  {
    name: "Taş Fırın Bademli Kruvasan",
    description: "Tereyağlı katmanlı hamur ve kavrulmuş file badem",
    price: "135,00 ₺",
    tags: ["Sert Kabuklu"],
    soldOut: true,
  },
] as const;

const SAMPLE_AI_EXTRACTED = [
  {
    category: "Kahvaltı & Fırın",
    items: [
      {
        name: "Serpme Köy Kahvaltısı",
        price: "480,00 ₺",
        allergens: ["Gluten", "Süt", "Yumurta"],
      },
      {
        name: "Tereyağlı Su Böreği",
        price: "175,00 ₺",
        allergens: ["Gluten", "Süt", "Yumurta"],
      },
    ],
  },
  {
    category: "Özel Kahveler",
    items: [
      {
        name: "Flat White",
        price: "115,00 ₺",
        allergens: ["Süt"],
      },
      {
        name: "Filtre Kahve (Tek Köken)",
        price: "95,00 ₺",
        allergens: [],
      },
    ],
  },
] as const;

const SAMPLE_PRICE_ROWS = [
  { name: "Ekşi Mayalı Avokado Tost", oldPrice: "210 ₺", newPrice: "245 ₺" },
  { name: "Izgara Dana Antrikot", oldPrice: "520 ₺", newPrice: "600 ₺" },
  { name: "Soğuk Demleme Latte", oldPrice: "110 ₺", newPrice: "130 ₺" },
  { name: "San Sebastian Cheesecake", oldPrice: "170 ₺", newPrice: "200 ₺" },
] as const;

export function MarketingPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("qr-menu");

  return (
    <div
      id="canli-onizleme"
      className="scroll-mt-24 overflow-hidden rounded-lg border border-border bg-card"
    >
      <div
        role="tablist"
        aria-label="Ürün önizleme sekmeleri"
        className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-2"
      >
        {PREVIEW_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`preview-panel-${tab.id}`}
              id={`preview-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm",
                isSelected
                  ? "border-border bg-card text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="p-4 sm:p-6">
        {activeTab === "qr-menu" ? (
          <div
            role="tabpanel"
            id="preview-panel-qr-menu"
            aria-labelledby="preview-tab-qr-menu"
            className="mx-auto max-w-2xl overflow-hidden rounded-lg border border-border bg-background"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  Mavi Fırın &amp; Kahve
                </p>
                <p className="text-xs text-muted-foreground">
                  Kadıköy, İstanbul ·{" "}
                  <span className="tabular-nums">08:30 – 23:00</span>
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-medium text-emerald-600">
                <span className="size-1.5 rounded-full bg-emerald-600" />
                Şu an Açık
              </span>
            </div>

            <div className="border-b border-border px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground">
                  <Search className="size-3.5 shrink-0" />
                  <span className="truncate">
                    Menüde ara... (ör. tost, kahve)
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground">
                  <SlidersHorizontal className="size-3.5" />
                  <span>TGK Filtre</span>
                </div>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs font-medium text-foreground">
                  İçermesin: Gluten
                </span>
                <span className="inline-flex items-center rounded-md border border-border bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">
                  Vejetaryen
                </span>
              </div>
            </div>

            <div className="divide-y divide-border">
              {SAMPLE_QR_ITEMS.map((item) => (
                <div
                  key={item.name}
                  className={cn(
                    "flex items-start justify-between gap-4 px-4 py-3.5",
                    item.soldOut && "opacity-60",
                  )}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-foreground">
                        {item.name}
                      </p>
                      {item.soldOut ? (
                        <span className="inline-flex items-center rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-600">
                          Tükendi
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {item.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {item.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                    {item.price}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Wifi className="size-3.5 shrink-0 text-foreground" />
                <span>
                  Misafir Wi-Fi:{" "}
                  <strong className="font-medium text-foreground">
                    MaviFirin_Guest
                  </strong>
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded border border-border bg-card px-2 py-0.5 font-medium text-foreground">
                <Copy className="size-3" />
                Şifreyi Kopyala
              </span>
            </div>
          </div>
        ) : null}

        {activeTab === "ai-import" ? (
          <div
            role="tabpanel"
            id="preview-panel-ai-import"
            aria-labelledby="preview-tab-ai-import"
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="rounded-lg border border-border bg-background p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <span className="text-xs font-medium text-muted-foreground">
                  Yüklenen Menü Sayfaları
                </span>
                <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium tabular-nums text-emerald-600">
                  2 sayfa · 18 ürün
                </span>
              </div>

              <div className="mt-3 divide-y divide-border rounded-md border border-border bg-card">
                <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium text-foreground">
                      menu-sayfa-1.jpg
                    </span>
                  </div>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    1,8 MB
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium text-foreground">
                      menu-sayfa-2.jpg
                    </span>
                  </div>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    2,1 MB
                  </span>
                </div>
              </div>

              <div className="mt-3 rounded-md border border-border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                Kategoriler, fiyatlar ve TGK 14 alerjen tahminleri otomatik
                ayrıştırıldı. Kaydetmeden önce taslak üzerinde düzenleme
                yapabilirsiniz.
              </div>
            </div>

            <div className="rounded-lg border border-border bg-background p-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <span className="text-xs font-medium text-foreground">
                  Çıkarılan Taslak Önizlemesi
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                  <Check className="size-3.5" />
                  Onaya Hazır
                </span>
              </div>

              <div className="mt-3 space-y-3">
                {SAMPLE_AI_EXTRACTED.map((group) => (
                  <div
                    key={group.category}
                    className="overflow-hidden rounded-md border border-border bg-card"
                  >
                    <div className="border-b border-border bg-muted/40 px-3 py-2 text-xs font-semibold text-foreground">
                      {group.category}
                    </div>
                    <div className="divide-y divide-border">
                      {group.items.map((item) => (
                        <div
                          key={item.name}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-xs"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="font-medium text-foreground">
                              {item.name}
                            </p>
                            {item.allergens.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {item.allergens.map((allergen) => (
                                  <span
                                    key={allergen}
                                    className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[11px] text-muted-foreground"
                                  >
                                    {allergen}
                                  </span>
                                ))}
                              </div>
                            ) : null}
                          </div>
                          <span className="shrink-0 font-semibold tabular-nums text-foreground">
                            {item.price}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {activeTab === "bulk-pdf" ? (
          <div
            role="tabpanel"
            id="preview-panel-bulk-pdf"
            aria-labelledby="preview-tab-bulk-pdf"
            className="grid grid-cols-1 gap-4 lg:grid-cols-12"
          >
            <div className="rounded-lg border border-border bg-background p-4 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                  <TrendingUp className="size-4 text-muted-foreground" />
                  <span>Toplu Fiyat Güncelleme Kuralı</span>
                </div>
                <span className="rounded-md border border-border bg-muted/40 px-2.5 py-0.5 text-xs font-medium tabular-nums text-foreground">
                  +%15 artış · Yukarı 5 ₺ yuvarla
                </span>
              </div>

              <div className="mt-3 overflow-hidden rounded-md border border-border bg-card">
                <div className="grid grid-cols-12 border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
                  <span className="col-span-6">Ürün</span>
                  <span className="col-span-3 text-right">Eski</span>
                  <span className="col-span-3 text-right">Yeni</span>
                </div>
                <div className="divide-y divide-border">
                  {SAMPLE_PRICE_ROWS.map((row) => (
                    <div
                      key={row.name}
                      className="grid grid-cols-12 items-center px-3 py-2.5 text-xs"
                    >
                      <span className="col-span-6 truncate font-medium text-foreground">
                        {row.name}
                      </span>
                      <span className="col-span-3 text-right tabular-nums text-muted-foreground line-through">
                        {row.oldPrice}
                      </span>
                      <span className="col-span-3 text-right font-semibold tabular-nums text-emerald-600">
                        {row.newPrice}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-border bg-background p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <span className="text-xs font-medium text-foreground">
                  A6 Masa Kartı PDF Önizlemesi
                </span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  105 × 148 mm
                </span>
              </div>

              <div className="mx-auto mt-4 flex w-full max-w-[210px] flex-col items-center rounded-md border border-border bg-card p-4 text-center">
                <div className="h-1 w-full rounded-sm bg-primary" />
                <p className="mt-3 text-xs font-semibold text-foreground">
                  Mavi Fırın &amp; Kahve
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Dijital Menümüz
                </p>

                <div className="my-3 rounded-md border border-border bg-background p-2.5">
                  <svg
                    viewBox="0 0 36 36"
                    className="size-20 text-foreground"
                    aria-hidden="true"
                  >
                    <rect
                      x="2"
                      y="2"
                      width="10"
                      height="10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <rect x="5" y="5" width="4" height="4" fill="currentColor" />
                    <rect
                      x="24"
                      y="2"
                      width="10"
                      height="10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <rect
                      x="27"
                      y="5"
                      width="4"
                      height="4"
                      fill="currentColor"
                    />
                    <rect
                      x="2"
                      y="24"
                      width="10"
                      height="10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <rect
                      x="5"
                      y="27"
                      width="4"
                      height="4"
                      fill="currentColor"
                    />
                    <rect x="15" y="4" width="3" height="3" fill="currentColor" />
                    <rect x="19" y="8" width="3" height="3" fill="currentColor" />
                    <rect
                      x="15"
                      y="15"
                      width="6"
                      height="6"
                      fill="currentColor"
                    />
                    <rect x="5" y="16" width="4" height="3" fill="currentColor" />
                    <rect
                      x="26"
                      y="16"
                      width="6"
                      height="3"
                      fill="currentColor"
                    />
                    <rect
                      x="16"
                      y="26"
                      width="4"
                      height="4"
                      fill="currentColor"
                    />
                    <rect
                      x="24"
                      y="24"
                      width="4"
                      height="3"
                      fill="currentColor"
                    />
                    <rect
                      x="29"
                      y="29"
                      width="5"
                      height="5"
                      fill="currentColor"
                    />
                  </svg>
                </div>

                <p className="text-[11px] font-medium text-foreground">
                  Menü için kameranızı okutun
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">
                  Wi-Fi: MaviFirin_Guest
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
