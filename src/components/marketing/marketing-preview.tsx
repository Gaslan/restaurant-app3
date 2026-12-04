"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Printer,
  Search,
  Sparkles,
  Smartphone,
  TrendingUp,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";

type PreviewTabId = "qr-menu" | "ai-import" | "bulk-pdf";
type RateOption = 10 | 15 | 20;
type PrintFormatOption = "a6" | "tent";

interface PreviewTab {
  id: PreviewTabId;
  label: string;
  urlPath: string;
  icon: React.ComponentType<{ className?: string }>;
}

const PREVIEW_TABS: readonly PreviewTab[] = [
  {
    id: "qr-menu",
    label: "Mobil QR Menü",
    urlPath: "menupanel.app/qr/galata-roastery",
    icon: Smartphone,
  },
  {
    id: "ai-import",
    label: "AI Menü Aktarma",
    urlPath: "menupanel.app/dashboard/menus/import",
    icon: Sparkles,
  },
  {
    id: "bulk-pdf",
    label: "Toplu Fiyat & PDF",
    urlPath: "menupanel.app/dashboard/pricing",
    icon: Printer,
  },
];

interface SampleQrItem {
  name: string;
  description: string;
  price: string;
  allergens: readonly string[];
  vegetarian: boolean;
  soldOut: boolean;
}

const SAMPLE_QR_ITEMS: readonly SampleQrItem[] = [
  {
    name: "Ekşi Mayalı Avokado Tost",
    description: "Poşe yumurta, çeri domates, çörek otu ve roka eşliğinde",
    price: "245,00 ₺",
    allergens: ["Gluten", "Yumurta"],
    vegetarian: true,
    soldOut: false,
  },
  {
    name: "Klasik San Sebastian Cheesecake",
    description: "Günlük taze pişirim, sıcak Belçika çikolatası sosu ile",
    price: "195,00 ₺",
    allergens: ["Süt", "Yumurta"],
    vegetarian: true,
    soldOut: false,
  },
  {
    name: "Kinoa & Izgara Sebze Kasesi",
    description: "Fırınlanmış balkabağı, nohut, tahin sos ve filizler",
    price: "275,00 ₺",
    allergens: ["Susam"],
    vegetarian: true,
    soldOut: false,
  },
  {
    name: "Izgara Dana Bonfile Şiş",
    description: "Közlenmiş biber, sumaklı soğan ve trüflü patates ile",
    price: "590,00 ₺",
    allergens: ["Süt"],
    vegetarian: false,
    soldOut: true,
  },
];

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

const BASE_PRICE_ITEMS = [
  { name: "Ekşi Mayalı Avokado Tost", basePrice: 210 },
  { name: "Izgara Dana Antrikot", basePrice: 520 },
  { name: "Soğuk Demleme Latte", basePrice: 110 },
  { name: "San Sebastian Cheesecake", basePrice: 170 },
] as const;

function calculateCeilFive(basePrice: number, ratePercent: RateOption): number {
  const increased = basePrice * (1 + ratePercent / 100);
  return Math.ceil(increased / 5) * 5;
}

export function MarketingPreview() {
  const [activeTab, setActiveTab] = useState<PreviewTabId>("qr-menu");
  const [excludeGluten, setExcludeGluten] = useState(false);
  const [excludeMilk, setExcludeMilk] = useState(false);
  const [onlyVegetarian, setOnlyVegetarian] = useState(false);
  const [wifiCopied, setWifiCopied] = useState(false);
  const [selectedRate, setSelectedRate] = useState<RateOption>(15);
  const [printFormat, setPrintFormat] = useState<PrintFormatOption>("a6");

  useEffect(() => {
    if (!wifiCopied) return;
    const timer = window.setTimeout(() => setWifiCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [wifiCopied]);

  const currentTabMeta =
    PREVIEW_TABS.find((t) => t.id === activeTab) ?? PREVIEW_TABS[0];

  const filteredQrItems = SAMPLE_QR_ITEMS.filter((item) => {
    if (excludeGluten && item.allergens.includes("Gluten")) return false;
    if (excludeMilk && item.allergens.includes("Süt")) return false;
    if (onlyVegetarian && !item.vegetarian) return false;
    return true;
  });

  return (
    <section
      id="canli-onizleme"
      className="scroll-mt-20 bg-background py-16 sm:py-20"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
              İnteraktif Ürün Turu
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Paneli ve QR menüyü kaydolmadan deneyin
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Aşağıdaki sekmelerde alerjen filtrelemesini test edin, AI menü
              çıktısını inceleyin veya toplu zam oranını değiştirip fiyatları
              canlı hesaplayın.
            </p>
          </div>
        </div>

        <div className="mt-8 overflow-hidden rounded-xl border border-border bg-card">
          {/* Uygulama Pencere Üst Çubuğu */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="size-2.5 rounded-full border border-border bg-background" />
              <span className="size-2.5 rounded-full border border-border bg-background" />
              <span className="size-2.5 rounded-full border border-border bg-background" />
            </div>
            <div className="min-w-0 flex-1 sm:max-w-md">
              <div className="truncate rounded-md border border-border bg-background px-3 py-1 text-center text-xs text-muted-foreground">
                {currentTabMeta.urlPath}
              </div>
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-emerald-600" />
              Canlı Etkileşim
            </span>
          </div>

          {/* Sekme Çubuğu */}
          <div
            role="tablist"
            aria-label="Ürün önizleme sekmeleri"
            className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/30 px-4 py-2.5"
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
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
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
                className="mx-auto max-w-3xl overflow-hidden rounded-lg border border-border bg-background"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      Galata Roastery &amp; Kitchen
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Beyoğlu, İstanbul ·{" "}
                      <span className="tabular-nums">08:00 – 23:30</span>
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
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {filteredQrItems.length} ürün listeleniyor
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Canlı Filtrele:
                    </span>
                    <button
                      type="button"
                      aria-pressed={excludeGluten}
                      onClick={() => setExcludeGluten((v) => !v)}
                      className={cn(
                        "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        excludeGluten
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted/40",
                      )}
                    >
                      İçermesin: Gluten
                    </button>
                    <button
                      type="button"
                      aria-pressed={excludeMilk}
                      onClick={() => setExcludeMilk((v) => !v)}
                      className={cn(
                        "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        excludeMilk
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted/40",
                      )}
                    >
                      İçermesin: Süt
                    </button>
                    <button
                      type="button"
                      aria-pressed={onlyVegetarian}
                      onClick={() => setOnlyVegetarian((v) => !v)}
                      className={cn(
                        "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                        onlyVegetarian
                          ? "border-emerald-600 bg-emerald-500/15 text-emerald-600"
                          : "border-border bg-card text-foreground hover:bg-muted/40",
                      )}
                    >
                      Yalnızca Vejetaryen
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-border">
                  {filteredQrItems.length > 0 ? (
                    filteredQrItems.map((item) => (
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
                            {item.vegetarian ? (
                              <span className="inline-flex items-center rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-600">
                                Vejetaryen
                              </span>
                            ) : null}
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {item.allergens.map((allergen) => (
                              <span
                                key={allergen}
                                className="rounded border border-border bg-muted/40 px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                              >
                                {allergen}
                              </span>
                            ))}
                          </div>
                        </div>
                        <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                          {item.price}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                      Seçili filtrelerin tümüne uyan örnek ürün kalmadı;
                      filtrelerden birini kaldırabilirsiniz.
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Wifi className="size-3.5 shrink-0 text-foreground" />
                    <span>
                      Misafir Wi-Fi:{" "}
                      <strong className="font-medium text-foreground">
                        Galata_Guest
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWifiCopied(true)}
                    className={cn(
                      "inline-flex items-center gap-1 rounded border px-2.5 py-1 font-medium transition-colors",
                      wifiCopied
                        ? "border-emerald-600/30 bg-emerald-500/15 text-emerald-600"
                        : "border-border bg-card text-foreground hover:bg-muted",
                    )}
                  >
                    {wifiCopied ? (
                      <>
                        <Check className="size-3" />
                        <span>Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" />
                        <span>Şifreyi Kopyala</span>
                      </>
                    )}
                  </button>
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
                        <FileText className="size-4 shrink-0 text-primary" />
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
                        <FileText className="size-4 shrink-0 text-primary" />
                        <span className="truncate font-medium text-foreground">
                          menu-sayfa-2.jpg
                        </span>
                      </div>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        2,1 MB
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-md border border-border bg-card p-2.5">
                      <p className="text-[11px] text-muted-foreground">
                        Okuma Doğruluğu
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                        %98
                      </p>
                    </div>
                    <div className="rounded-md border border-border bg-card p-2.5">
                      <p className="text-[11px] text-muted-foreground">
                        Analiz Süresi
                      </p>
                      <p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">
                        4,2 sn
                      </p>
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
                      <TrendingUp className="size-4 text-primary" />
                      <span>Oran Seçin &amp; Anında Hesaplayın</span>
                    </div>
                    <div className="flex items-center gap-1">
                      {([10, 15, 20] as const).map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => setSelectedRate(rate)}
                          className={cn(
                            "rounded border px-2 py-0.5 text-xs font-semibold tabular-nums transition-colors",
                            selectedRate === rate
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card text-foreground hover:bg-muted",
                          )}
                        >
                          +%{rate}
                        </button>
                      ))}
                    </div>
                  </div>

                  <p className="mt-2.5 text-xs tabular-nums text-muted-foreground">
                    Kural:{" "}
                    <strong className="font-medium text-foreground">
                      +%{selectedRate} artış · Yukarı 5 ₺ yuvarlama
                    </strong>
                  </p>

                  <div className="mt-3 overflow-hidden rounded-md border border-border bg-card">
                    <div className="grid grid-cols-12 border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground">
                      <span className="col-span-6">Ürün</span>
                      <span className="col-span-3 text-right">Eski</span>
                      <span className="col-span-3 text-right">Yeni</span>
                    </div>
                    <div className="divide-y divide-border">
                      {BASE_PRICE_ITEMS.map((row) => {
                        const updated = calculateCeilFive(
                          row.basePrice,
                          selectedRate,
                        );
                        return (
                          <div
                            key={row.name}
                            className="grid grid-cols-12 items-center px-3 py-2.5 text-xs"
                          >
                            <span className="col-span-6 truncate font-medium text-foreground">
                              {row.name}
                            </span>
                            <span className="col-span-3 text-right tabular-nums text-muted-foreground line-through">
                              {row.basePrice} ₺
                            </span>
                            <span className="col-span-3 text-right font-semibold tabular-nums text-emerald-600">
                              {updated} ₺
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-lg border border-border bg-background p-4 lg:col-span-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setPrintFormat("a6")}
                        className={cn(
                          "rounded border px-2 py-0.5 text-xs font-medium transition-colors",
                          printFormat === "a6"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted",
                        )}
                      >
                        Tekli A6
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintFormat("tent")}
                        className={cn(
                          "rounded border px-2 py-0.5 text-xs font-medium transition-colors",
                          printFormat === "tent"
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-foreground hover:bg-muted",
                        )}
                      >
                        Masa Çadırı
                      </button>
                    </div>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {printFormat === "a6" ? "105 × 148 mm" : "A4 Çift Yüz"}
                    </span>
                  </div>

                  <div className="mx-auto mt-4 flex w-full max-w-[220px] flex-col items-center rounded-md border border-border bg-card p-4 text-center">
                    <div className="h-1.5 w-full rounded-sm bg-primary" />
                    <p className="mt-3 text-xs font-semibold text-foreground">
                      Galata Roastery &amp; Kitchen
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {printFormat === "a6"
                        ? "Dijital Menümüz"
                        : "Katlanabilir Masa Çadırı"}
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
                        <rect
                          x="5"
                          y="5"
                          width="4"
                          height="4"
                          fill="currentColor"
                        />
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
                        <rect
                          x="15"
                          y="4"
                          width="3"
                          height="3"
                          fill="currentColor"
                        />
                        <rect
                          x="19"
                          y="8"
                          width="3"
                          height="3"
                          fill="currentColor"
                        />
                        <rect
                          x="15"
                          y="15"
                          width="6"
                          height="6"
                          fill="currentColor"
                        />
                        <rect
                          x="5"
                          y="16"
                          width="4"
                          height="3"
                          fill="currentColor"
                        />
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
                      Wi-Fi: Galata_Guest
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
