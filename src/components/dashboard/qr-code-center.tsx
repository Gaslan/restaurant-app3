"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  FileText,
  Globe,
  ImageDown,
  Palette,
  QrCode,
} from "lucide-react";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { PageHeader } from "@/components/dashboard/page-header";
import { QrPrintStudio } from "@/components/dashboard/qr-print-studio";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Restaurant } from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

type QrColorMode = "brand" | "mono";

interface QrCodeCenterProps {
  restaurant: Restaurant;
  publicUrl: string;
}

function getRestaurantInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "R";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function triggerDownload(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

export function QrCodeCenter({ restaurant, publicUrl }: QrCodeCenterProps) {
  const [activeTab, setActiveTab] = useState("pdf-studio");
  const [colorMode, setColorMode] = useState<QrColorMode>("brand");
  const [copied, setCopied] = useState(false);

  const exportCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const exportSvgRef = useRef<SVGSVGElement | null>(null);

  const brandPrimary = restaurant.branding.primaryColor || "#18181b";
  const qrFgColor = colorMode === "brand" ? brandPrimary : "#000000";

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      toast.success(tr.qr.copiedLink);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Bağlantı kopyalanamadı.");
    }
  }

  function handleDownloadPng() {
    const canvas = exportCanvasRef.current;
    if (!canvas) {
      toast.error("QR kod görseli oluşturulamadı.");
      return;
    }

    const filename = `${restaurant.slug}-qr-menu.png`;

    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((blob) => {
        if (!blob) {
          toast.error("PNG dosyası oluşturulamadı.");
          return;
        }
        triggerDownload(blob, filename);
        toast.success("Yüksek çözünürlüklü PNG indirildi.");
      }, "image/png");
      return;
    }

    const dataUrl = canvas.toDataURL("image/png");
    const anchor = document.createElement("a");
    anchor.href = dataUrl;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    toast.success("Yüksek çözünürlüklü PNG indirildi.");
  }

  function handleDownloadSvg() {
    const svgElement = exportSvgRef.current;
    if (!svgElement) {
      toast.error("SVG çıktısı oluşturulamadı.");
      return;
    }

    const serializer = new XMLSerializer();
    let svgMarkup = serializer.serializeToString(svgElement);
    if (!svgMarkup.includes("xmlns=")) {
      svgMarkup = svgMarkup.replace(
        "<svg",
        '<svg xmlns="http://www.w3.org/2000/svg"',
      );
    }
    const xmlContent = `<?xml version="1.0" encoding="UTF-8"?>\n${svgMarkup}`;
    const blob = new Blob([xmlContent], {
      type: "image/svg+xml;charset=utf-8",
    });

    triggerDownload(blob, `${restaurant.slug}-qr-menu.svg`);
    toast.success("Vektörel SVG dosyası indirildi.");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.qr.centerTitle}
        description={tr.qr.centerDescription}
      />

      {!restaurant.isActive ? (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>{tr.qr.inactiveWarning}</span>
          </div>
          <Link
            href={`/dashboard/${restaurant.id}/settings`}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "shrink-0 bg-background",
            )}
          >
            {tr.qr.inactiveAction}
          </Link>
        </div>
      ) : null}

      {/* Üst Bağlantı Paylaşım Şeridi */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Globe className="size-4 shrink-0 text-muted-foreground" />
            <span>{tr.qr.linkCardTitle}</span>
          </div>
          <p className="truncate font-mono text-xs text-muted-foreground">
            {publicUrl}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyUrl}
          >
            {copied ? (
              <Check className="size-4 text-emerald-600" />
            ) : (
              <Copy className="size-4" />
            )}
            <span>{copied ? "Kopyalandı" : tr.qr.copyLink}</span>
          </Button>

          <Link
            href={`/qr/${restaurant.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ variant: "default", size: "sm" }))}
          >
            <span>{tr.qr.openInNewTab}</span>
            <ExternalLink className="size-4" />
          </Link>
        </div>
      </div>

      {/* Baskıya Hazır PDF Stüdyosu & Hızlı PNG/SVG Sekmeleri */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (typeof value === "string") {
            setActiveTab(value);
          }
        }}
        className="space-y-6"
      >
        <div className="max-w-full overflow-x-auto border-b border-border pb-1">
          <TabsList variant="line" className="h-auto w-max gap-1">
            <TabsTrigger value="pdf-studio" className="h-(--control-height) gap-2 px-3.5">
              <FileText className="size-4" />
              <span>{tr.qr.printStudio.tabPdfStudio}</span>
            </TabsTrigger>
            <TabsTrigger value="quick-export" className="h-(--control-height) gap-2 px-3.5">
              <QrCode className="size-4" />
              <span>{tr.qr.printStudio.tabQuickExport}</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="pdf-studio">
          <QrPrintStudio restaurant={restaurant} publicUrl={publicUrl} />
        </TabsContent>

        <TabsContent value="quick-export">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-4 rounded-lg border border-border bg-card p-5">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
                    <Palette className="size-4" />
                    <span>{tr.qr.colorStyleTitle}</span>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Baskı zeminine göre marka renginizi veya klasik siyah-beyaz
                    stili seçin.
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setColorMode("brand")}
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      colorMode === "brand"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="size-6 shrink-0 rounded-full border border-border"
                        style={{ backgroundColor: brandPrimary }}
                      />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {tr.qr.colorStyleBrand}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {brandPrimary}
                        </p>
                      </div>
                    </div>
                    {colorMode === "brand" ? (
                      <Badge variant="default">Seçili</Badge>
                    ) : null}
                  </button>

                  <button
                    type="button"
                    onClick={() => setColorMode("mono")}
                    className={cn(
                      "flex items-center justify-between rounded-lg border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      colorMode === "mono"
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/40",
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="size-6 shrink-0 rounded-full border border-border"
                        style={{ backgroundColor: "#000000" }}
                      />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {tr.qr.colorStyleMono}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          #000000
                        </p>
                      </div>
                    </div>
                    {colorMode === "mono" ? (
                      <Badge variant="default">Seçili</Badge>
                    ) : null}
                  </button>
                </div>
              </div>

              <div className="space-y-4 rounded-lg border border-border bg-card p-5">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
                    <Download className="size-4" />
                    <span>{tr.qr.downloadSectionTitle}</span>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {tr.qr.downloadSectionDescription}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button
                    type="button"
                    size="lg"
                    className="tabular-nums"
                    onClick={handleDownloadPng}
                  >
                    <ImageDown className="size-4" />
                    <span>{tr.qr.downloadPng}</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleDownloadSvg}
                  >
                    <FileCode2 className="size-4" />
                    <span>{tr.qr.downloadSvg}</span>
                  </Button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="space-y-4 rounded-lg border border-border bg-card p-5 lg:sticky lg:top-6">
                <div className="space-y-1">
                  <h2 className="flex items-center gap-2 text-base font-semibold tracking-tight text-foreground">
                    <QrCode className="size-4" />
                    <span>{tr.qr.tableCardPreviewTitle}</span>
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Masalara yerleştirilecek kart görünümü.
                  </p>
                </div>

                <div className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
                  <div
                    className="h-2.5 w-full"
                    style={{
                      backgroundColor: brandPrimary,
                    }}
                  />

                  <div className="flex flex-col items-center space-y-4 px-6 py-7 text-center">
                    <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-background">
                      {restaurant.logo ? (
                        <Image
                          src={restaurant.logo.url}
                          alt={restaurant.name}
                          width={64}
                          height={64}
                          unoptimized
                          className="size-full object-contain p-1.5"
                        />
                      ) : (
                        <span
                          className="flex size-full items-center justify-center text-lg font-bold text-primary-foreground"
                          style={{ backgroundColor: brandPrimary }}
                        >
                          {getRestaurantInitials(restaurant.name)}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold tracking-tight text-foreground">
                        {restaurant.name}
                      </h3>
                      {restaurant.description ? (
                        <p className="mx-auto max-w-xs text-xs leading-relaxed text-muted-foreground">
                          {restaurant.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="rounded-lg border border-border bg-background p-4">
                      <QRCodeSVG
                        value={publicUrl}
                        size={212}
                        level="H"
                        fgColor={qrFgColor}
                        bgColor="#ffffff"
                        marginSize={2}
                        title={`${restaurant.name} QR Menü`}
                      />
                    </div>

                    <div className="space-y-1 pt-1">
                      <p
                        className="text-sm font-semibold"
                        style={{ color: brandPrimary }}
                      >
                        {tr.qr.tableCardScanHint}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        /qr/{restaurant.slug}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Yüksek çözünürlüklü PNG ve temiz vektörel SVG dışa aktarımı için gizli render alanı */}
      <div className="sr-only" aria-hidden="true">
        <QRCodeCanvas
          ref={exportCanvasRef}
          value={publicUrl}
          size={1024}
          level="H"
          fgColor={qrFgColor}
          bgColor="#ffffff"
          marginSize={4}
        />
        <QRCodeSVG
          ref={exportSvgRef}
          value={publicUrl}
          size={512}
          level="H"
          fgColor={qrFgColor}
          bgColor="#ffffff"
          marginSize={4}
        />
      </div>
    </div>
  );
}
