"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileText,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { commitMenuImportAction } from "@/actions/menu-import.actions";
import { EmptyState } from "@/components/dashboard/empty-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { PriceNumberInput } from "@/components/dashboard/price-number-input";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  DIETARY_NOTICES,
  TGK_ALLERGENS,
  roundToTwoDecimals,
  type AllergenKey,
  type CurrencyCode,
  type DietaryNoticeKey,
  type ExtractedCategoryDraft,
  type ExtractedMenuDraft,
  type ExtractedProductDraft,
  type ImportQuotaStatus,
  type Menu,
} from "@/core/domain";
import { getCurrencySymbol } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { compressMenuSourceFile } from "@/lib/image-compress";
import { cn } from "@/lib/utils";

interface AiMenuImporterProps {
  restaurantId: string;
  restaurantName: string;
  currency: CurrencyCode;
  existingMenus: Menu[];
  initialQuota: ImportQuotaStatus;
}

interface SelectedSourceItem {
  id: string;
  file: File;
  previewUrl: string | null;
}

type AnalysisStage = "idle" | "compressing" | "analyzing";

const MAX_FILES = 5;
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_SET = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function createClientId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `draft-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatFileSizeKb(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

function syncProductPriceWithVariations(
  product: ExtractedProductDraft,
): ExtractedProductDraft {
  if (product.variations.length === 0) {
    return product;
  }
  const minPrice = product.variations.reduce(
    (min, item) => (item.price < min ? item.price : min),
    product.variations[0].price,
  );
  return {
    ...product,
    price: roundToTwoDecimals(minPrice),
  };
}

export function AiMenuImporter({
  restaurantId,
  restaurantName,
  currency,
  existingMenus,
  initialQuota,
}: AiMenuImporterProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedItemsRef = useRef<SelectedSourceItem[]>([]);

  const newMenuNameId = useId();
  const newMenuDescId = useId();
  const existingMenuSelectId = useId();
  const saveAsDraftSwitchId = useId();

  const [quota, setQuota] = useState<ImportQuotaStatus>(initialQuota);
  const [selectedFiles, setSelectedFiles] = useState<SelectedSourceItem[]>([]);
  const [isDragActive, setIsDragActive] = useState(false);
  const [analysisStage, setAnalysisStage] = useState<AnalysisStage>("idle");
  const [extractError, setExtractError] = useState<string | null>(null);

  const [draft, setDraft] = useState<ExtractedMenuDraft | null>(null);
  const [targetMode, setTargetMode] = useState<"new_menu" | "existing_menu">(
    "new_menu",
  );
  const [newMenuName, setNewMenuName] = useState("");
  const [newMenuDescription, setNewMenuDescription] = useState("");
  const [existingMenuId, setExistingMenuId] = useState(
    existingMenus[0]?.id ?? "",
  );
  const [saveAsDraft, setSaveAsDraft] = useState(true);
  const [expandedProducts, setExpandedProducts] = useState<
    Record<string, boolean>
  >({});
  const [isCommitting, setIsCommitting] = useState(false);

  const currencySymbol = getCurrencySymbol(currency);

  useEffect(() => {
    selectedItemsRef.current = selectedFiles;
  }, [selectedFiles]);

  useEffect(() => {
    return () => {
      for (const item of selectedItemsRef.current) {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  function addCandidateFiles(fileList: FileList | File[]) {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;

    setExtractError(null);
    const availableSlots = MAX_FILES - selectedFiles.length;
    if (availableSlots <= 0) {
      toast.error(tr.menuImport.maxFilesError);
      return;
    }

    const accepted: SelectedSourceItem[] = [];
    for (const file of incoming) {
      if (accepted.length >= availableSlots) {
        toast.error(tr.menuImport.maxFilesError);
        break;
      }

      if (!ALLOWED_MIME_SET.has(file.type)) {
        toast.error(tr.menuImport.invalidFileTypeError);
        continue;
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE_BYTES) {
        toast.error(tr.menuImport.fileTooLargeError);
        continue;
      }

      const previewUrl = file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : null;

      accepted.push({
        id: createClientId(),
        file,
        previewUrl,
      });
    }

    if (accepted.length > 0) {
      setSelectedFiles((prev) => [...prev, ...accepted]);
    }
  }

  function handleFileInputChange(event: ChangeEvent<HTMLInputElement>) {
    if (event.target.files) {
      addCandidateFiles(event.target.files);
    }
    event.target.value = "";
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragActive(false);
    if (analysisStage !== "idle" || !quota.canImport) return;
    if (event.dataTransfer.files) {
      addCandidateFiles(event.dataTransfer.files);
    }
  }

  function removeSelectedFile(id: string) {
    setSelectedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function resetAll() {
    for (const item of selectedFiles) {
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    }
    setSelectedFiles([]);
    setDraft(null);
    setTargetMode("new_menu");
    setNewMenuName("");
    setNewMenuDescription("");
    setSaveAsDraft(true);
    setExpandedProducts({});
    setExtractError(null);
  }

  async function handleAnalyzeMenu() {
    if (
      analysisStage !== "idle" ||
      selectedFiles.length === 0 ||
      !quota.canImport
    ) {
      return;
    }

    setExtractError(null);
    setAnalysisStage("compressing");

    try {
      const processedFiles = await Promise.all(
        selectedFiles.map((item) => compressMenuSourceFile(item.file)),
      );

      for (const file of processedFiles) {
        if (file.size > MAX_FILE_SIZE_BYTES) {
          throw new Error(tr.menuImport.fileTooLargeError);
        }
      }

      setAnalysisStage("analyzing");

      const formData = new FormData();
      for (const file of processedFiles) {
        formData.append("files", file);
      }

      const response = await fetch(
        `/api/dashboard/restaurants/${restaurantId}/menu-import/extract`,
        {
          method: "POST",
          body: formData,
        },
      );

      const payload = (await response.json()) as {
        draft?: ExtractedMenuDraft;
        quota?: ImportQuotaStatus;
        error?: string;
      };

      if (!response.ok || !payload.draft) {
        const message =
          payload.error || "Menü analizi başarısız oldu. Lütfen tekrar deneyin.";
        setExtractError(message);
        toast.error(message);
        return;
      }

      if (payload.quota) {
        setQuota(payload.quota);
      }

      setDraft(payload.draft);
      setNewMenuName(payload.draft.suggestedMenuName || "İçe Aktarılan Menü");
      setNewMenuDescription("");
      setTargetMode("new_menu");
      setSaveAsDraft(true);

      const initialExpanded: Record<string, boolean> = {};
      for (const category of payload.draft.categories) {
        for (const product of category.products) {
          if (product.variations.length > 0) {
            initialExpanded[product.id] = true;
          }
        }
      }
      setExpandedProducts(initialExpanded);
      toast.success("Menü taslağı oluşturuldu. Lütfen kontrol edip kaydedin.");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : tr.errors.unexpected;
      setExtractError(message);
      toast.error(message);
    } finally {
      setAnalysisStage("idle");
    }
  }

  function updateCategory(
    categoryId: string,
    updater: (category: ExtractedCategoryDraft) => ExtractedCategoryDraft,
  ) {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        categories: prev.categories.map((cat) =>
          cat.id === categoryId ? updater(cat) : cat,
        ),
      };
    });
  }

  function addCategory() {
    setDraft((prev) => {
      if (!prev) return prev;
      if (prev.categories.length >= 50) {
        toast.error("En fazla 50 kategori ekleyebilirsiniz.");
        return prev;
      }
      const newCategory: ExtractedCategoryDraft = {
        id: createClientId(),
        name: `Yeni Kategori ${prev.categories.length + 1}`,
        products: [
          {
            id: createClientId(),
            name: "Yeni Ürün",
            price: 0,
            variations: [],
            allergenKeys: [],
            dietaryKeys: [],
            confidence: "low",
            reviewNote: "Elle eklendi — fiyatı kontrol edin",
          },
        ],
      };
      return {
        ...prev,
        categories: [...prev.categories, newCategory],
      };
    });
  }

  function deleteCategory(categoryId: string) {
    setDraft((prev) => {
      if (!prev) return prev;
      if (prev.categories.length <= 1) {
        toast.error("Taslakta en az 1 kategori kalmalıdır.");
        return prev;
      }
      return {
        ...prev,
        categories: prev.categories.filter((cat) => cat.id !== categoryId),
      };
    });
  }

  function addProduct(categoryId: string) {
    const newProduct: ExtractedProductDraft = {
      id: createClientId(),
      name: "Yeni Ürün",
      price: 0,
      variations: [],
      allergenKeys: [],
      dietaryKeys: [],
      confidence: "low",
      reviewNote: "Elle eklendi — fiyatı kontrol edin",
    };

    updateCategory(categoryId, (category) => ({
      ...category,
      products: [...category.products, newProduct],
    }));
  }

  function updateProduct(
    categoryId: string,
    productId: string,
    updater: (product: ExtractedProductDraft) => ExtractedProductDraft,
  ) {
    updateCategory(categoryId, (category) => ({
      ...category,
      products: category.products.map((product) =>
        product.id === productId ? updater(product) : product,
      ),
    }));
  }

  function deleteProduct(categoryId: string, productId: string) {
    updateCategory(categoryId, (category) => {
      if (category.products.length <= 1) {
        toast.error("Her kategoride en az 1 ürün bulunmalıdır.");
        return category;
      }
      return {
        ...category,
        products: category.products.filter((item) => item.id !== productId),
      };
    });
  }

  function toggleAllergenKey(
    categoryId: string,
    productId: string,
    key: AllergenKey,
  ) {
    updateProduct(categoryId, productId, (product) => {
      const exists = product.allergenKeys.includes(key);
      return {
        ...product,
        allergenKeys: exists
          ? product.allergenKeys.filter((item) => item !== key)
          : [...product.allergenKeys, key],
      };
    });
  }

  function toggleDietaryKey(
    categoryId: string,
    productId: string,
    key: DietaryNoticeKey,
  ) {
    updateProduct(categoryId, productId, (product) => {
      const exists = product.dietaryKeys.includes(key);
      return {
        ...product,
        dietaryKeys: exists
          ? product.dietaryKeys.filter((item) => item !== key)
          : [...product.dietaryKeys, key],
      };
    });
  }

  function addVariation(categoryId: string, productId: string) {
    updateProduct(categoryId, productId, (product) => {
      if (product.variations.length >= 20) {
        toast.error("Bir üründe en fazla 20 varyasyon olabilir.");
        return product;
      }
      const next = {
        ...product,
        variations: [
          ...product.variations,
          {
            id: createClientId(),
            label:
              product.variations.length === 0
                ? "Standart"
                : `Seçenek ${product.variations.length + 1}`,
            price: product.price,
          },
        ],
      };
      return syncProductPriceWithVariations(next);
    });
  }

  function updateVariation(
    categoryId: string,
    productId: string,
    variationId: string,
    patch: { label?: string; price?: number },
  ) {
    updateProduct(categoryId, productId, (product) => {
      const next = {
        ...product,
        variations: product.variations.map((variation) =>
          variation.id === variationId
            ? { ...variation, ...patch }
            : variation,
        ),
      };
      return syncProductPriceWithVariations(next);
    });
  }

  function deleteVariation(
    categoryId: string,
    productId: string,
    variationId: string,
  ) {
    updateProduct(categoryId, productId, (product) => {
      const next = {
        ...product,
        variations: product.variations.filter(
          (variation) => variation.id !== variationId,
        ),
      };
      return syncProductPriceWithVariations(next);
    });
  }

  async function handleCommitDraft() {
    if (!draft || isCommitting) return;

    if (targetMode === "new_menu" && newMenuName.trim().length < 2) {
      toast.error("Yeni menü adı en az 2 karakter olmalıdır.");
      return;
    }

    if (targetMode === "existing_menu" && !existingMenuId) {
      toast.error("Lütfen hedef menüyü seçin.");
      return;
    }

    setIsCommitting(true);
    try {
      const result = await commitMenuImportAction(restaurantId, {
        targetMode,
        existingMenuId:
          targetMode === "existing_menu" ? existingMenuId : undefined,
        newMenuName:
          targetMode === "new_menu" ? newMenuName.trim() : undefined,
        newMenuDescription:
          targetMode === "new_menu" ? newMenuDescription.trim() : undefined,
        importAsActive: !saveAsDraft,
        categories: draft.categories,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(
        `${result.data.categoriesCount} kategori ve ${result.data.productsCount} ürün menüye aktarıldı.`,
      );
      router.push(`/dashboard/${restaurantId}/menus/${result.data.menuId}`);
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsCommitting(false);
    }
  }

  const totalCategoriesCount = draft?.categories.length ?? 0;
  const totalProductsCount =
    draft?.categories.reduce((sum, cat) => sum + cat.products.length, 0) ?? 0;
  const lowConfidenceCount =
    draft?.categories.reduce(
      (sum, cat) =>
        sum +
        cat.products.filter(
          (item) => item.confidence === "low" || item.price === 0,
        ).length,
      0,
    ) ?? 0;

  const activeExistingMenu = existingMenus.find(
    (menu) => menu.id === existingMenuId,
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.menuImport.pageTitle}
        description={`${restaurantName} — ${tr.menuImport.pageDescription}`}
        actions={
          <Badge
            variant={quota.canImport ? "outline" : "destructive"}
            className="h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium tabular-nums shadow-none"
          >
            <Sparkles className="size-3.5" />
            <span>
              {tr.menuImport.quotaBadgePrefix} {quota.used} / {quota.limit}{" "}
              {tr.menuImport.quotaBadgeSuffix}
            </span>
          </Badge>
        }
      />

      {!draft ? (
        !quota.canImport ? (
          <EmptyState
            icon={<Sparkles className="size-5" />}
            title={tr.menuImport.quotaReachedTitle}
            description={tr.menuImport.quotaReachedDescription}
            action={
              <Link
                href={`/dashboard/${restaurantId}/subscription`}
                className={cn(
                  buttonVariants({ variant: "default" }),
                  "shadow-none",
                )}
              >
                {tr.menuImport.goToSubscription}
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (analysisStage === "idle") {
                  setIsDragActive(true);
                }
              }}
              onDragLeave={() => setIsDragActive(false)}
              onDrop={handleDrop}
              className={cn(
                "flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors shadow-none",
                isDragActive
                  ? "border-primary bg-muted/40"
                  : "border-border bg-muted/20",
              )}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,application/pdf"
                className="sr-only"
                disabled={analysisStage !== "idle"}
                onChange={handleFileInputChange}
              />

              <div className="mb-3 flex size-11 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground">
                <Upload className="size-5" />
              </div>

              <h2 className="text-sm font-semibold text-foreground sm:text-base">
                {tr.menuImport.uploadTitle}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {tr.menuImport.uploadHint}
              </p>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {tr.menuImport.uploadFormatHint}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={
                    analysisStage !== "idle" || selectedFiles.length >= MAX_FILES
                  }
                  onClick={() => fileInputRef.current?.click()}
                  className="gap-1.5 shadow-none"
                >
                  <Plus className="size-4" />
                  <span>{tr.menuImport.selectFilesButton}</span>
                </Button>

                {selectedFiles.length > 0 ? (
                  <Button
                    type="button"
                    disabled={analysisStage !== "idle"}
                    onClick={handleAnalyzeMenu}
                    className="gap-1.5 shadow-none"
                  >
                    {analysisStage !== "idle" ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Sparkles className="size-4" />
                    )}
                    <span>
                      {analysisStage === "compressing"
                        ? tr.menuImport.preparingStage
                        : analysisStage === "analyzing"
                          ? tr.menuImport.analyzingStage
                          : tr.menuImport.analyzeButton}
                    </span>
                  </Button>
                ) : null}
              </div>
            </div>

            {extractError ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <p>{extractError}</p>
              </div>
            ) : null}

            {selectedFiles.length > 0 ? (
              <div className="rounded-lg border border-border bg-card shadow-none">
                <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                  <span className="text-xs font-medium text-muted-foreground tabular-nums">
                    Seçilen Sayfalar ({selectedFiles.length} / {MAX_FILES})
                  </span>
                  <button
                    type="button"
                    disabled={analysisStage !== "idle"}
                    onClick={resetAll}
                    className="inline-flex h-(--control-height) items-center rounded-md px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
                  >
                    Temizle
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-5">
                  {selectedFiles.map((item, index) => (
                    <div
                      key={item.id}
                      className="relative flex flex-col overflow-hidden rounded-md border border-border bg-background"
                    >
                      <div className="relative flex aspect-[3/4] items-center justify-center bg-muted/30">
                        {item.previewUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.previewUrl}
                            alt={item.file.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <div className="flex flex-col items-center gap-1.5 px-2 text-center text-muted-foreground">
                            <FileText className="size-7" />
                            <span className="text-[11px] font-medium">PDF</span>
                          </div>
                        )}

                        <span className="absolute top-1.5 left-1.5 rounded border border-border bg-background/95 px-1.5 py-0.5 text-[11px] font-semibold text-foreground tabular-nums">
                          {index + 1}
                        </span>

                        <button
                          type="button"
                          disabled={analysisStage !== "idle"}
                          aria-label={`${item.file.name} — ${tr.menuImport.removeFileLabel}`}
                          onClick={() => removeSelectedFile(item.id)}
                          className="absolute top-1.5 right-1.5 flex size-(--control-height) items-center justify-center rounded border border-border bg-background/95 text-muted-foreground transition-colors hover:text-destructive disabled:opacity-50"
                        >
                          <X className="size-4" />
                        </button>
                      </div>

                      <div className="border-t border-border px-2 py-1.5">
                        <p className="truncate text-xs font-medium text-foreground">
                          {item.file.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {formatFileSizeKb(item.file.size)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )
      ) : (
        <div className="space-y-6 pb-4">
          {/* Üst Kehribar Bilgilendirme Bandı */}
          <div className="space-y-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-foreground">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <div className="space-y-1">
                <p className="font-medium">{tr.menuImport.reviewNotice}</p>
                {lowConfidenceCount > 0 ? (
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {lowConfidenceCount}{" "}
                    {tr.menuImport.lowConfidenceSummarySuffix}.
                  </p>
                ) : null}
              </div>
            </div>

            {draft.warnings.length > 0 ? (
              <ul className="list-disc space-y-0.5 pl-6 text-xs text-muted-foreground">
                {draft.warnings.map((warning, idx) => (
                  <li key={`${warning}-${idx}`}>{warning}</li>
                ))}
              </ul>
            ) : null}
          </div>

          {/* Kayıt Hedefi Kartı */}
          <section className="space-y-4 rounded-lg border border-border bg-card p-5 shadow-none">
            <h2 className="text-sm font-semibold tracking-tight text-foreground">
              {tr.menuImport.targetCardTitle}
            </h2>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="space-y-3">
                <div
                  role="radiogroup"
                  aria-label={tr.menuImport.targetCardTitle}
                  className="grid grid-cols-2 gap-1.5 rounded-md border border-border bg-muted/40 p-1"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={targetMode === "new_menu"}
                    disabled={isCommitting}
                    onClick={() => setTargetMode("new_menu")}
                    className={cn(
                      "inline-flex h-(--control-height) items-center justify-center rounded-sm px-3 text-xs font-medium transition-colors",
                      targetMode === "new_menu"
                        ? "border border-border bg-background text-foreground shadow-none"
                        : "border border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tr.menuImport.targetNewMenu}
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={targetMode === "existing_menu"}
                    disabled={isCommitting || existingMenus.length === 0}
                    onClick={() => setTargetMode("existing_menu")}
                    className={cn(
                      "inline-flex h-(--control-height) items-center justify-center rounded-sm px-3 text-xs font-medium transition-colors disabled:opacity-50",
                      targetMode === "existing_menu"
                        ? "border border-border bg-background text-foreground shadow-none"
                        : "border border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tr.menuImport.targetExistingMenu}
                  </button>
                </div>

                {targetMode === "new_menu" ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={newMenuNameId}>
                        {tr.menuImport.newMenuNameLabel}
                      </Label>
                      <Input
                        id={newMenuNameId}
                        value={newMenuName}
                        onChange={(event) => setNewMenuName(event.target.value)}
                        placeholder={tr.menuImport.newMenuNamePlaceholder}
                        maxLength={80}
                        disabled={isCommitting}
                        className="shadow-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={newMenuDescId}>
                        {tr.menuImport.newMenuDescriptionLabel}
                      </Label>
                      <Input
                        id={newMenuDescId}
                        value={newMenuDescription}
                        onChange={(event) =>
                          setNewMenuDescription(event.target.value)
                        }
                        placeholder={tr.menuImport.newMenuDescriptionPlaceholder}
                        maxLength={300}
                        disabled={isCommitting}
                        className="shadow-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor={existingMenuSelectId}>
                      {tr.menuImport.existingMenuLabel}
                    </Label>
                    {existingMenus.length === 0 ? (
                      <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                        {tr.menuImport.noExistingMenus}
                      </p>
                    ) : (
                      <Select
                        value={existingMenuId}
                        onValueChange={(value) => {
                          if (typeof value === "string" && value.length > 0) {
                            setExistingMenuId(value);
                          }
                        }}
                        disabled={isCommitting}
                      >
                        <SelectTrigger
                          id={existingMenuSelectId}
                          className="w-full shadow-none"
                        >
                          <SelectValue>
                            {activeExistingMenu?.name ??
                              tr.menuImport.existingMenuPlaceholder}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent className="shadow-none">
                          {existingMenus.map((menu) => (
                            <SelectItem key={menu.id} value={menu.id}>
                              {menu.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-4 py-3">
                <div className="space-y-0.5">
                  <Label
                    htmlFor={saveAsDraftSwitchId}
                    className="text-sm font-medium text-foreground"
                  >
                    {tr.menuImport.saveAsDraftLabel}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {tr.menuImport.saveAsDraftHint}
                  </p>
                </div>
                <Switch
                  id={saveAsDraftSwitchId}
                  checked={saveAsDraft}
                  disabled={isCommitting}
                  onCheckedChange={setSaveAsDraft}
                  className="shadow-none"
                />
              </div>
            </div>
          </section>

          {/* Kategori ve Ürün Taslak Listesi */}
          <div className="space-y-4">
            {draft.categories.map((category) => (
              <section
                key={category.id}
                className="overflow-hidden rounded-lg border border-border bg-card shadow-none"
              >
                <div className="flex flex-col gap-2 border-b border-border bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <Input
                      value={category.name}
                      aria-label={tr.menuImport.categoryNamePlaceholder}
                      placeholder={tr.menuImport.categoryNamePlaceholder}
                      maxLength={80}
                      disabled={isCommitting}
                      onChange={(event) =>
                        updateCategory(category.id, (prevCat) => ({
                          ...prevCat,
                          name: event.target.value,
                        }))
                      }
                      className="max-w-sm bg-background font-semibold shadow-none"
                    />
                    <Badge
                      variant="secondary"
                      className="shrink-0 tabular-nums shadow-none"
                    >
                      {category.products.length} ürün
                    </Badge>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isCommitting}
                      onClick={() => addProduct(category.id)}
                      className="gap-1 shadow-none"
                    >
                      <Plus className="size-3.5" />
                      <span>{tr.menuImport.addProductButton}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isCommitting || draft.categories.length <= 1}
                      aria-label={`${category.name} — ${tr.menuImport.deleteCategoryLabel}`}
                      onClick={() => deleteCategory(category.id)}
                      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>

                <div className="divide-y divide-border">
                  {category.products.map((product) => {
                    const needsCheck =
                      product.confidence === "low" || product.price === 0;
                    const isExpanded = Boolean(expandedProducts[product.id]);

                    return (
                      <div key={product.id} className="bg-card">
                        <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-start">
                          <div className="min-w-0 flex-1 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              {needsCheck ? (
                                <Badge
                                  variant="outline"
                                  className="border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                >
                                  {tr.menuImport.checkBadge}
                                </Badge>
                              ) : null}

                              {product.reviewNote ? (
                                <span className="text-xs text-muted-foreground">
                                  {product.reviewNote}
                                </span>
                              ) : null}

                              {product.variations.length > 0 ? (
                                <Badge
                                  variant="secondary"
                                  className="tabular-nums shadow-none"
                                >
                                  {product.variations.length} varyasyon
                                </Badge>
                              ) : null}

                              {product.allergenKeys.length > 0 ? (
                                <Badge
                                  variant="outline"
                                  className="tabular-nums shadow-none"
                                >
                                  {product.allergenKeys.length} alerjen
                                </Badge>
                              ) : null}
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                              <div className="sm:col-span-5">
                                <Input
                                  value={product.name}
                                  aria-label={
                                    tr.menuImport.productNamePlaceholder
                                  }
                                  placeholder={
                                    tr.menuImport.productNamePlaceholder
                                  }
                                  maxLength={100}
                                  disabled={isCommitting}
                                  onChange={(event) =>
                                    updateProduct(
                                      category.id,
                                      product.id,
                                      (prevProd) => ({
                                        ...prevProd,
                                        name: event.target.value,
                                      }),
                                    )
                                  }
                                  className="shadow-none"
                                />
                              </div>

                              <div className="sm:col-span-7">
                                <Input
                                  value={product.description ?? ""}
                                  aria-label={
                                    tr.menuImport.productDescriptionPlaceholder
                                  }
                                  placeholder={
                                    tr.menuImport.productDescriptionPlaceholder
                                  }
                                  maxLength={600}
                                  disabled={isCommitting}
                                  onChange={(event) =>
                                    updateProduct(
                                      category.id,
                                      product.id,
                                      (prevProd) => ({
                                        ...prevProd,
                                        description: event.target.value,
                                      }),
                                    )
                                  }
                                  className="shadow-none"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 lg:shrink-0 lg:justify-end">
                            <div className="w-36">
                              <PriceNumberInput
                                value={product.price}
                                currencySymbol={currencySymbol}
                                size="sm"
                                disabled={
                                  isCommitting || product.variations.length > 0
                                }
                                ariaLabel={`${product.name} fiyatı`}
                                onChange={(nextPrice) =>
                                  updateProduct(
                                    category.id,
                                    product.id,
                                    (prevProd) => ({
                                      ...prevProd,
                                      price: nextPrice,
                                    }),
                                  )
                                }
                              />
                            </div>

                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={isCommitting}
                                onClick={() =>
                                  setExpandedProducts((prev) => ({
                                    ...prev,
                                    [product.id]: !prev[product.id],
                                  }))
                                }
                                className="gap-1.5 px-3 text-xs shadow-none"
                              >
                                <span>{tr.menuImport.detailsToggle}</span>
                                {isExpanded ? (
                                  <ChevronUp className="size-3.5" />
                                ) : (
                                  <ChevronDown className="size-3.5" />
                                )}
                              </Button>

                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={
                                  isCommitting || category.products.length <= 1
                                }
                                aria-label={`${product.name} — ${tr.menuImport.deleteProductLabel}`}
                                onClick={() =>
                                  deleteProduct(category.id, product.id)
                                }
                                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {isExpanded ? (
                          <div className="space-y-4 border-t border-border bg-muted/20 px-4 py-3.5">
                            {/* Varyasyonlar */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground">
                                  {tr.menuImport.variationsTitle}
                                </span>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  disabled={isCommitting}
                                  onClick={() =>
                                    addVariation(category.id, product.id)
                                  }
                                  className="gap-1 shadow-none"
                                >
                                  <Plus className="size-3" />
                                  <span>{tr.menuImport.addVariationButton}</span>
                                </Button>
                              </div>

                              {product.variations.length > 0 ? (
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {product.variations.map((variation) => (
                                    <div
                                      key={variation.id}
                                      className="flex items-center gap-2 rounded-md border border-border bg-background p-2"
                                    >
                                      <Input
                                        value={variation.label}
                                        placeholder={
                                          tr.menuImport
                                            .variationLabelPlaceholder
                                        }
                                        maxLength={60}
                                        disabled={isCommitting}
                                        onChange={(event) =>
                                          updateVariation(
                                            category.id,
                                            product.id,
                                            variation.id,
                                            { label: event.target.value },
                                          )
                                        }
                                        className="min-w-0 flex-1 text-xs shadow-none"
                                      />
                                      <div className="w-32 shrink-0">
                                        <PriceNumberInput
                                          value={variation.price}
                                          currencySymbol={currencySymbol}
                                          size="sm"
                                          disabled={isCommitting}
                                          ariaLabel={`${variation.label} fiyatı`}
                                          onChange={(nextPrice) =>
                                            updateVariation(
                                              category.id,
                                              product.id,
                                              variation.id,
                                              { price: nextPrice },
                                            )
                                          }
                                        />
                                      </div>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-xs"
                                        disabled={isCommitting}
                                        aria-label="Varyasyonu sil"
                                        onClick={() =>
                                          deleteVariation(
                                            category.id,
                                            product.id,
                                            variation.id,
                                          )
                                        }
                                        className="text-muted-foreground hover:text-destructive"
                                      >
                                        <X className="size-3.5" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              ) : null}
                            </div>

                            {/* TGK 14 Alerjen Seçicisi */}
                            <div className="space-y-1.5">
                              <span className="block text-xs font-medium text-muted-foreground">
                                {tr.menuImport.allergensTitle}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {TGK_ALLERGENS.map((allergen) => {
                                  const selected =
                                    product.allergenKeys.includes(allergen.key);
                                  return (
                                    <button
                                      key={allergen.key}
                                      type="button"
                                      disabled={isCommitting}
                                      onClick={() =>
                                        toggleAllergenKey(
                                          category.id,
                                          product.id,
                                          allergen.key,
                                        )
                                      }
                                      className={cn(
                                        "inline-flex h-(--control-height) items-center rounded-md border px-3 text-xs font-medium transition-colors",
                                        selected
                                          ? "border-primary bg-primary text-primary-foreground"
                                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                                      )}
                                    >
                                      {allergen.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Beslenme Bildirimleri */}
                            <div className="space-y-1.5">
                              <span className="block text-xs font-medium text-muted-foreground">
                                {tr.menuImport.dietaryTitle}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {DIETARY_NOTICES.map((notice) => {
                                  const selected =
                                    product.dietaryKeys.includes(notice.key);
                                  return (
                                    <button
                                      key={notice.key}
                                      type="button"
                                      disabled={isCommitting}
                                      onClick={() =>
                                        toggleDietaryKey(
                                          category.id,
                                          product.id,
                                          notice.key,
                                        )
                                      }
                                      className={cn(
                                        "inline-flex h-(--control-height) items-center rounded-md border px-3 text-xs font-medium transition-colors",
                                        selected
                                          ? "border-primary bg-primary text-primary-foreground"
                                          : "border-border bg-background text-muted-foreground hover:text-foreground",
                                      )}
                                    >
                                      {notice.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            <div>
              <Button
                type="button"
                variant="outline"
                disabled={isCommitting}
                onClick={addCategory}
                className="gap-1.5 shadow-none"
              >
                <Plus className="size-4" />
                <span>{tr.menuImport.addCategoryButton}</span>
              </Button>
            </div>
          </div>

          {/* Yapışkan Alt Onay Çubuğu */}
          <div className="sticky bottom-0 z-10 flex flex-col gap-3 border-t border-border bg-background/95 py-3 backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-medium text-foreground tabular-nums">
              {totalCategoriesCount} kategori · {totalProductsCount} ürün içe
              aktarılacak
            </p>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={isCommitting}
                onClick={resetAll}
                className="gap-1.5 shadow-none"
              >
                <RotateCcw className="size-4" />
                <span>{tr.menuImport.startOverButton}</span>
              </Button>

              <Button
                type="button"
                disabled={isCommitting}
                onClick={handleCommitDraft}
                className="gap-1.5 shadow-none"
              >
                {isCommitting ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                <span>
                  {isCommitting
                    ? tr.menuImport.committingButton
                    : tr.menuImport.commitButton}
                </span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
