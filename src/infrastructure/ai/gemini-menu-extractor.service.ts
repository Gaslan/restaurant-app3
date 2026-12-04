import { randomUUID } from "node:crypto";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  DIETARY_NOTICES,
  TGK_ALLERGENS,
  isAllergenKey,
  isDietaryNoticeKey,
  roundToTwoDecimals,
  type AllergenKey,
  type CurrencyCode,
  type DietaryNoticeKey,
  type ExtractedCategoryDraft,
  type ExtractedMenuDraft,
  type ExtractedProductDraft,
  type ExtractedVariationDraft,
  type ExtractionConfidence,
} from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import type {
  IMenuExtractorService,
  MenuSourceFile,
} from "@/core/services/menu-extractor.service";

const DEFAULT_GEMINI_MENU_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_GEMINI_MENU_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
] as const;
const RETIRED_GEMINI_MODELS = new Set([
  "gemini-2.5-flash",
  "models/gemini-2.5-flash",
]);

const MENU_EXTRACTION_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    suggestedMenuName: {
      type: Type.STRING,
      description:
        "Menü sayfalarından çıkarılan kısa ve uygun menü adı (örn. Ana Menü, Kahvaltı Menüsü).",
    },
    warnings: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Bulanık alan, eksik sayfa veya okunamayan fiyatlar hakkında kısa Türkçe uyarılar.",
    },
    categories: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "Kategori adı (örn. Başlangıçlar, Ana Yemekler).",
          },
          description: {
            type: Type.STRING,
            description: "Menüde varsa kısa kategori açıklaması.",
          },
          products: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: {
                  type: Type.STRING,
                  description: "Ürün adı.",
                },
                description: {
                  type: Type.STRING,
                  description: "Menüde varsa ürün açıklaması veya içeriği.",
                },
                price: {
                  type: Type.NUMBER,
                  description:
                    "Ürün fiyatı. Varyasyon varsa en düşük/varsayılan varyasyon fiyatıyla aynı olmalıdır. Okunamıyorsa 0 yazılmalıdır.",
                },
                variations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: {
                        type: Type.STRING,
                        description:
                          "Porsiyon veya boyut adı (örn. Küçük, Orta, Büyük, Tek, 1.5 Porsiyon).",
                      },
                      price: {
                        type: Type.NUMBER,
                        description: "Bu varyasyonun sayısal fiyatı.",
                      },
                    },
                    required: ["label", "price"],
                  },
                },
                allergenKeys: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    "Yalnızca çok bariz durumlarda geçerli TGK alerjen anahtarları.",
                },
                dietaryKeys: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    "Yalnızca çok bariz durumlarda geçerli beslenme bildirimi anahtarları.",
                },
                confidence: {
                  type: Type.STRING,
                  format: "enum",
                  enum: ["high", "medium", "low"],
                  description: "Okuma güven düzeyi.",
                },
                reviewNote: {
                  type: Type.STRING,
                  description:
                    "Fiyat veya isim net değilse işletmecinin kontrol etmesi için kısa Türkçe not.",
                },
              },
              required: [
                "name",
                "price",
                "variations",
                "allergenKeys",
                "dietaryKeys",
                "confidence",
              ],
            },
          },
        },
        required: ["name", "products"],
      },
    },
  },
  required: ["suggestedMenuName", "warnings", "categories"],
};

function buildSystemInstruction(): string {
  const allergenCatalogLines = TGK_ALLERGENS.map(
    (item) => `- "${item.key}": ${item.label} (${item.description})`,
  ).join("\n");

  const dietaryCatalogLines = DIETARY_NOTICES.map(
    (item) => `- "${item.key}": ${item.label}`,
  ).join("\n");

  return [
    "Sen restoran kağıt menülerini ve PDF menüleri dijital menü taslağına dönüştüren uzman bir menü çıkarım asistanısın.",
    "Gönderilen tüm sayfa görsellerini veya PDF sayfalarını sayfa sırasına göre incele ve tek bir tutarlı menü taslağı üret.",
    "",
    "Temel Kurallar:",
    "1. Kategorileri ve her kategorinin altındaki ürünleri menüdeki göründükleri sırayla çıkar.",
    "2. Aynı kategorinin devamı sonraki sayfada yer alıyorsa mantıklı biçimde tek kategori altında birleştir.",
    "3. Ürünlerde porsiyon/boyut seçenekleri (ör. Küçük/Orta/Büyük, Tek/1.5 Porsiyon, 33cl/1L) varsa bunları `variations` dizisine koy ve ürünün `price` alanını en düşük (veya tek/varsayılan) varyasyon fiyatına eşitle.",
    "4. Fiyat okunamıyor, kesilmiş veya eksikse `price: 0`, `confidence: \"low\"` ve kısa Türkçe bir `reviewNote` (ör. \"Fiyat net okunamadı\") yaz. Ürün adı veya içeriği bulanıksa yine `confidence: \"low\"` veya `\"medium\"` ve kısa `reviewNote` ekle.",
    "5. Fiyatları para birimi sembolü olmadan saf sayı olarak döndür (ör. 145.50). Binlik ayraçları doğru yorumla (ör. Türkçe menüde 1.250 TL -> 1250).",
    "6. Yalnızca ürün adı veya açıklamasından çok bariz biçimde anlaşılan durumlarda alerjen ve beslenme anahtarlarını öner; emin değilsen boş dizi (`[]`) bırak. Asla listede olmayan anahtar uydurma.",
    "7. Çıktı dili Türkçe olmalıdır. Menüde yabancı dilde başlık yoksa `suggestedMenuName` için uygun bir Türkçe isim öner (ör. \"Ana Menü\", \"Kahvaltı Menüsü\").",
    "",
    "Geçerli TGK 14 Alerjen Anahtarları (`allergenKeys` için yalnızca bu anahtarları kullan):",
    allergenCatalogLines,
    "",
    "Geçerli Beslenme Bildirimi Anahtarları (`dietaryKeys` için yalnızca bu anahtarları kullan):",
    dietaryCatalogLines,
  ].join("\n");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clampString(value: unknown, maxLength: number): string {
  if (typeof value !== "string") {
    return "";
  }
  const trimmed = value.trim().replace(/\s+/g, " ");
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength).trim() : trimmed;
}

function sanitizePrice(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return roundToTwoDecimals(Math.min(value, 10_000_000));
  }
  if (typeof value === "string") {
    const parsed = Number(value.trim().replace(",", "."));
    if (Number.isFinite(parsed) && parsed >= 0) {
      return roundToTwoDecimals(Math.min(parsed, 10_000_000));
    }
  }
  return 0;
}

function sanitizeConfidence(value: unknown): ExtractionConfidence {
  if (value === "high" || value === "medium" || value === "low") {
    return value;
  }
  return "medium";
}

function dedupeAllergenKeys(value: unknown): AllergenKey[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(new Set(value.filter(isAllergenKey)));
}

function dedupeDietaryKeys(value: unknown): DietaryNoticeKey[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return Array.from(new Set(value.filter(isDietaryNoticeKey)));
}

function normalizeProductName(rawName: unknown): string | null {
  const name = clampString(rawName, 100);
  if (!name) {
    return null;
  }
  if (name.length === 1) {
    return `${name} Ürünü`;
  }
  return name;
}

function normalizeCategoryName(rawName: unknown, fallbackIndex: number): string {
  const name = clampString(rawName, 80);
  if (name.length >= 2) {
    return name;
  }
  return `Kategori ${fallbackIndex + 1}`;
}

function normalizeVariation(raw: unknown): ExtractedVariationDraft | null {
  if (!isRecord(raw)) {
    return null;
  }
  const label = clampString(raw.label, 60);
  if (!label) {
    return null;
  }
  return {
    id: randomUUID(),
    label,
    price: sanitizePrice(raw.price),
  };
}

function normalizeProduct(raw: unknown): ExtractedProductDraft | null {
  if (!isRecord(raw)) {
    return null;
  }

  const name = normalizeProductName(raw.name);
  if (!name) {
    return null;
  }

  const variations: ExtractedVariationDraft[] = Array.isArray(raw.variations)
    ? raw.variations
        .map(normalizeVariation)
        .filter((item): item is ExtractedVariationDraft => item !== null)
        .slice(0, 20)
    : [];

  let price = sanitizePrice(raw.price);
  if (variations.length > 0) {
    price = variations.reduce(
      (min, item) => (item.price < min ? item.price : min),
      variations[0].price,
    );
  }

  let confidence = sanitizeConfidence(raw.confidence);
  let reviewNote = clampString(raw.reviewNote, 200) || undefined;

  if (price === 0 && confidence === "high") {
    confidence = "low";
  }
  if (price === 0 && !reviewNote) {
    reviewNote = "Fiyat net okunamadı";
  }

  const description = clampString(raw.description, 600) || undefined;

  return {
    id: randomUUID(),
    name,
    ...(description ? { description } : {}),
    price,
    variations,
    allergenKeys: dedupeAllergenKeys(raw.allergenKeys),
    dietaryKeys: dedupeDietaryKeys(raw.dietaryKeys),
    confidence,
    ...(reviewNote ? { reviewNote } : {}),
  };
}

function normalizeExtractedDraft(raw: unknown): ExtractedMenuDraft {
  if (!isRecord(raw)) {
    throw new ValidationError(
      "AI servisi geçerli bir menü taslağı döndüremedi. Lütfen tekrar deneyin.",
    );
  }

  const suggestedMenuName =
    clampString(raw.suggestedMenuName, 80) || "İçe Aktarılan Menü";

  const warnings = Array.isArray(raw.warnings)
    ? raw.warnings
        .map((item) => clampString(item, 240))
        .filter((item) => item.length > 0)
        .slice(0, 10)
    : [];

  const rawCategories = Array.isArray(raw.categories) ? raw.categories : [];
  const categories: ExtractedCategoryDraft[] = [];

  for (const rawCategory of rawCategories) {
    if (!isRecord(rawCategory)) {
      continue;
    }

    const rawProducts = Array.isArray(rawCategory.products)
      ? rawCategory.products
      : [];
    const products = rawProducts
      .map(normalizeProduct)
      .filter((item): item is ExtractedProductDraft => item !== null);

    if (products.length === 0) {
      continue;
    }

    const description = clampString(rawCategory.description, 300) || undefined;

    categories.push({
      id: randomUUID(),
      name: normalizeCategoryName(rawCategory.name, categories.length),
      ...(description ? { description } : {}),
      products,
    });
  }

  const totalProducts = categories.reduce(
    (sum, category) => sum + category.products.length,
    0,
  );

  if (categories.length === 0 || totalProducts === 0) {
    throw new ValidationError(
      "Yüklenen dosyalarda okunabilir menü ürünü bulunamadı. Lütfen daha net bir menü fotoğrafı yükleyin.",
    );
  }

  return {
    suggestedMenuName,
    warnings,
    categories: categories.slice(0, 50),
  };
}

function extractApiErrorStatus(error: unknown): number | null {
  if (typeof error === "object" && error !== null) {
    const status = (error as { status?: unknown }).status;
    if (typeof status === "number" && Number.isFinite(status)) {
      return status;
    }
  }
  return null;
}

function mapGeminiApiError(error: unknown): DomainError {
  const status = extractApiErrorStatus(error);
  if (status === 401 || status === 403) {
    return new DomainError(
      "AI servisi kimlik doğrulaması başarısız oldu. Lütfen GEMINI_API_KEY ayarını kontrol edin.",
      "AI_AUTH_FAILED",
      502,
    );
  }
  if (status === 404) {
    return new DomainError(
      "Yapılandırılan AI modeli şu anda kullanılamıyor. Lütfen GEMINI_MENU_MODEL ayarını kontrol edin.",
      "AI_MODEL_UNAVAILABLE",
      502,
    );
  }
  if (status === 429) {
    return new DomainError(
      "AI servisi şu anda istek limitine ulaştı. Lütfen kısa süre sonra tekrar deneyin.",
      "AI_RATE_LIMITED",
      429,
    );
  }
  if (status === 503) {
    return new DomainError(
      "AI servisi şu anda yoğun talep nedeniyle geçici olarak yanıt veremiyor. Lütfen birkaç saniye sonra tekrar deneyin.",
      "AI_TEMPORARILY_UNAVAILABLE",
      503,
    );
  }
  return new DomainError(
    "AI menü analizi sırasında bir bağlantı veya servis hatası oluştu. Lütfen tekrar deneyin.",
    "AI_EXTRACTION_FAILED",
    502,
  );
}

export class GeminiMenuExtractorService implements IMenuExtractorService {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (this.client) {
      return this.client;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new DomainError(
        "AI menü analizi yapılandırması eksik (GEMINI_API_KEY tanımlı değil).",
        "AI_CONFIG_MISSING",
        503,
      );
    }

    this.client = new GoogleGenAI({ apiKey });
    return this.client;
  }

  private resolveCandidateModels(): string[] {
    const rawConfigured = process.env.GEMINI_MENU_MODEL?.trim() || "";
    const normalizedConfigured = rawConfigured.replace(/^models\//, "");

    const primary =
      !normalizedConfigured || RETIRED_GEMINI_MODELS.has(rawConfigured)
        ? DEFAULT_GEMINI_MENU_MODEL
        : normalizedConfigured;

    return Array.from(new Set([primary, ...FALLBACK_GEMINI_MENU_MODELS]));
  }

  async extractMenuDraft(
    files: MenuSourceFile[],
    options: { currency: CurrencyCode; restaurantName: string },
  ): Promise<ExtractedMenuDraft> {
    if (files.length === 0) {
      throw new ValidationError("Analiz için en az 1 menü dosyası gereklidir.");
    }

    const client = this.getClient();
    const candidateModels = this.resolveCandidateModels();

    const fileParts = files.map((file) => ({
      inlineData: {
        data: file.buffer.toString("base64"),
        mimeType: file.mimeType,
      },
    }));

    const userPrompt = [
      `Restoran adı: ${options.restaurantName}`,
      `Para birimi: ${options.currency}`,
      `Gönderilen dosya sayısı: ${files.length}`,
      "Yukarıdaki menü görsellerini veya PDF sayfalarını sırasıyla inceleyip yapılandırılmış JSON menü taslağını oluştur.",
    ].join("\n");

    let responseText: string | undefined;
    let lastError: unknown = null;

    for (const model of candidateModels) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: [
            ...fileParts,
            { text: userPrompt },
          ],
          config: {
            systemInstruction: buildSystemInstruction(),
            responseMimeType: "application/json",
            responseSchema: MENU_EXTRACTION_RESPONSE_SCHEMA,
            temperature: 0.1,
          },
        });
        responseText = response.text;
        lastError = null;
        break;
      } catch (error) {
        if (error instanceof DomainError) {
          throw error;
        }
        lastError = error;
        const status = extractApiErrorStatus(error);
        console.error(
          `[GeminiMenuExtractorService] Model ${model} başarısız (status: ${status ?? "unknown"}):`,
          error,
        );
        // Yalnızca model bulunamadığında (404) veya geçici yoğunlukta (503) yedek modele geç.
        if (status === 404 || status === 503) {
          continue;
        }
        throw mapGeminiApiError(error);
      }
    }

    if (lastError !== null) {
      throw mapGeminiApiError(lastError);
    }

    if (!responseText) {
      throw new ValidationError(
        "AI servisinden boş yanıt alındı. Lütfen daha net bir menü görseliyle tekrar deneyin.",
      );
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(responseText);
    } catch {
      console.error(
        "[GeminiMenuExtractorService] JSON parse hatası:",
        responseText.slice(0, 300),
      );
      throw new ValidationError(
        "AI yanıtı okunamadı. Lütfen daha net bir menü fotoğrafıyla tekrar deneyin.",
      );
    }

    return normalizeExtractedDraft(parsedJson);
  }
}
