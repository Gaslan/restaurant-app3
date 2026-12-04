import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  SUPPORTED_LOCALES,
  type LocaleTranslationBundle,
  type LocalizedTextFields,
  type ProductLocalizedFields,
  type TargetLocaleCode,
} from "@/core/domain";
import { DomainError, ValidationError } from "@/core/errors/domain-errors";
import type {
  IMenuTranslatorService,
  MenuTranslationRequest,
} from "@/core/services/menu-translator.service";

const DEFAULT_GEMINI_TRANSLATOR_MODEL = "gemini-2.5-flash";
const FALLBACK_GEMINI_TRANSLATOR_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gemini-3.5-flash-lite",
] as const;

const PRODUCT_CHUNK_SIZE = 25;
const MAX_PRODUCT_CHUNK_CONCURRENCY = 2;

const STRUCTURE_TRANSLATION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    slogan: {
      type: Type.STRING,
      description:
        "Çevrilmiş restoran sloganı veya açıklaması. Kaynak slogan boşsa boş string döndür.",
    },
    menus: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Girdide verilen menü id değeri (birebir aynı kalmalı).",
          },
          name: {
            type: Type.STRING,
            description: "Çevrilmiş menü adı.",
          },
          description: {
            type: Type.STRING,
            description:
              "Çevrilmiş menü açıklaması. Kaynak açıklama boşsa boş string döndür.",
          },
        },
        required: ["id", "name"],
      },
    },
    categories: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description:
              "Girdide verilen kategori id değeri (birebir aynı kalmalı).",
          },
          name: {
            type: Type.STRING,
            description: "Çevrilmiş kategori adı.",
          },
          description: {
            type: Type.STRING,
            description:
              "Çevrilmiş kategori açıklaması. Kaynak açıklama boşsa boş string döndür.",
          },
        },
        required: ["id", "name"],
      },
    },
  },
  required: ["menus", "categories"],
};

const PRODUCTS_TRANSLATION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    products: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Girdide verilen ürün id değeri (birebir aynı kalmalı).",
          },
          name: {
            type: Type.STRING,
            description: "Çevrilmiş ürün adı.",
          },
          description: {
            type: Type.STRING,
            description:
              "Çevrilmiş ürün açıklaması. Kaynak açıklama boşsa boş string döndür.",
          },
          variations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: {
                  type: Type.STRING,
                  description:
                    "Girdide verilen varyasyon id değeri (birebir aynı kalmalı).",
                },
                label: {
                  type: Type.STRING,
                  description: "Çevrilmiş porsiyon veya boyut etiketi.",
                },
              },
              required: ["id", "label"],
            },
          },
          optionGroups: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: {
                  type: Type.STRING,
                  description:
                    "Girdide verilen opsiyon grubu id değeri (birebir aynı kalmalı).",
                },
                name: {
                  type: Type.STRING,
                  description: "Çevrilmiş opsiyon grubu başlığı.",
                },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: {
                        type: Type.STRING,
                        description:
                          "Girdide verilen opsiyon seçeneği id değeri (birebir aynı kalmalı).",
                      },
                      label: {
                        type: Type.STRING,
                        description: "Çevrilmiş opsiyon seçeneği etiketi.",
                      },
                    },
                    required: ["id", "label"],
                  },
                },
              },
              required: ["id", "name", "options"],
            },
          },
        },
        required: ["id", "name", "variations", "optionGroups"],
      },
    },
  },
  required: ["products"],
};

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
      "AI çeviri servisi kimlik doğrulaması başarısız oldu. Lütfen GEMINI_API_KEY ayarını kontrol edin.",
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
    "AI menü çevirisi sırasında bir bağlantı veya servis hatası oluştu. Lütfen tekrar deneyin.",
    "AI_TRANSLATION_FAILED",
    502,
  );
}

function buildSystemInstruction(targetLocale: TargetLocaleCode): string {
  const meta = SUPPORTED_LOCALES[targetLocale];

  const lines = [
    "Sen restoran menüleri konusunda uzman, gastronomi terminolojisine hakim profesyonel bir menü çevirmenisin.",
    `Görevin Türkçe restoran menü metinlerini ${meta.labelTr} (${meta.nativeLabel}, kod: ${meta.code}) diline doğal, iştah açıcı ve kısa biçimde çevirmektir.`,
    "",
    "Temel Kurallar:",
    "1. Restoran menüsü tonunu koru: başlıklar kısa ve net, açıklamalar doğal ve iştah açıcı olsun.",
    "2. Geleneksel ve yöresel Türk yemek adlarını (ör. Lahmacun, İskender, Baklava, Adana Kebap, Menemen, Ayran, Künefe, Börek, Mantı, Kokoreç) garip birebir çevirilere zorlama; hedef dilde özgün/anlaşılır biçimde koru (gerekirse harf çevirisi yap) ve açıklamasını doğal şekilde çevir.",
    "3. Girdide verilen her `id` değerini çıktı JSON'ında birebir aynı koru; asla yeni öğe uydurma, öğe atlama veya ID değiştirme.",
    "4. Kaynak `description` veya `slogan` alanı boşsa çıktıda da boş bırak (`\"\"`); sıfırdan içerik veya açıklama uydurma.",
    "5. Gramaj, hacim ve porsiyon sayılarını (ör. 200g, 33cl, 1.5) doğru ve hedef dile uygun biçimde koru.",
  ];

  if (targetLocale === "ar") {
    lines.push(
      "6. Arapça (ar) çevirilerde tüm Arapça konuşan misafirlerin rahatça anlayacağı modern standart mutfak Arapçası (العربية الفصحى الحديثة للمطاعم) kullan.",
    );
  }

  return lines.join("\n");
}

async function runWithConcurrency<T, R>(
  items: readonly T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (items.length === 0) {
    return [];
  }

  const results = new Array<R>(items.length);
  let nextIndex = 0;

  async function runNext(): Promise<void> {
    while (true) {
      const currentIndex = nextIndex;
      nextIndex += 1;
      if (currentIndex >= items.length) {
        return;
      }
      results[currentIndex] = await worker(items[currentIndex], currentIndex);
    }
  }

  const workerCount = Math.min(Math.max(1, concurrency), items.length);
  await Promise.all(Array.from({ length: workerCount }, () => runNext()));
  return results;
}

export class GeminiMenuTranslatorService implements IMenuTranslatorService {
  private client: GoogleGenAI | null = null;

  private getClient(): GoogleGenAI {
    if (this.client) {
      return this.client;
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      throw new DomainError(
        "AI menü çevirisi yapılandırması eksik (GEMINI_API_KEY tanımlı değil).",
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
    const primary = normalizedConfigured || DEFAULT_GEMINI_TRANSLATOR_MODEL;

    return Array.from(new Set([primary, ...FALLBACK_GEMINI_TRANSLATOR_MODELS]));
  }

  private async generateStructuredJson(
    systemInstruction: string,
    userPrompt: string,
    responseSchema: Schema,
  ): Promise<unknown> {
    const client = this.getClient();
    const candidateModels = this.resolveCandidateModels();

    let responseText: string | undefined;
    let lastError: unknown = null;

    for (const model of candidateModels) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: [{ text: userPrompt }],
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema,
            temperature: 0.2,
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
          `[GeminiMenuTranslatorService] Model ${model} başarısız (status: ${status ?? "unknown"}):`,
          error,
        );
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
        "AI çeviri servisinden boş yanıt alındı. Lütfen tekrar deneyin.",
      );
    }

    try {
      return JSON.parse(responseText);
    } catch {
      console.error(
        "[GeminiMenuTranslatorService] JSON parse hatası:",
        responseText.slice(0, 300),
      );
      throw new ValidationError(
        "AI çeviri yanıtı okunamadı. Lütfen tekrar deneyin.",
      );
    }
  }

  private async translateStructure(
    input: MenuTranslationRequest,
    systemInstruction: string,
  ): Promise<{
    slogan?: string;
    menus: Record<string, LocalizedTextFields>;
    categories: Record<string, LocalizedTextFields>;
  }> {
    const hasSlogan = Boolean(input.slogan && input.slogan.trim().length > 0);
    if (
      !hasSlogan &&
      input.menus.length === 0 &&
      input.categories.length === 0
    ) {
      return { menus: {}, categories: {} };
    }

    const payload = {
      restaurantName: input.restaurantName,
      slogan: hasSlogan ? input.slogan!.trim() : "",
      menus: input.menus.map((menu) => ({
        id: menu.id,
        name: menu.name,
        description: menu.description,
      })),
      categories: input.categories.map((category) => ({
        id: category.id,
        name: category.name,
        description: category.description,
      })),
    };

    const prompt = [
      `Restoran: ${input.restaurantName}`,
      `Hedef dil: ${SUPPORTED_LOCALES[input.targetLocale].labelTr} (${input.targetLocale})`,
      "Aşağıdaki JSON içindeki restoran sloganı, menü adları/açıklamaları ve kategori adları/açıklamalarını çevir. Tüm `id` değerlerini birebir koru:",
      JSON.stringify(payload),
    ].join("\n\n");

    const raw = await this.generateStructuredJson(
      systemInstruction,
      prompt,
      STRUCTURE_TRANSLATION_SCHEMA,
    );

    if (!isRecord(raw)) {
      throw new ValidationError("AI çeviri çıktısı geçersiz biçimde döndü.");
    }

    const menuSourceMap = new Map(
      input.menus.map((item) => [item.id, item]),
    );
    const categorySourceMap = new Map(
      input.categories.map((item) => [item.id, item]),
    );

    const slogan = hasSlogan
      ? clampString(raw.slogan, 200) || undefined
      : undefined;

    const menus: Record<string, LocalizedTextFields> = {};
    if (Array.isArray(raw.menus)) {
      for (const item of raw.menus) {
        if (!isRecord(item) || typeof item.id !== "string") {
          continue;
        }
        const source = menuSourceMap.get(item.id);
        if (!source) {
          continue;
        }
        const name = clampString(item.name, 120);
        const description = source.description.trim()
          ? clampString(item.description, 600)
          : "";
        if (name || description) {
          menus[source.id] = {
            ...(name ? { name } : {}),
            ...(description ? { description } : {}),
          };
        }
      }
    }

    const categories: Record<string, LocalizedTextFields> = {};
    if (Array.isArray(raw.categories)) {
      for (const item of raw.categories) {
        if (!isRecord(item) || typeof item.id !== "string") {
          continue;
        }
        const source = categorySourceMap.get(item.id);
        if (!source) {
          continue;
        }
        const name = clampString(item.name, 120);
        const description = source.description.trim()
          ? clampString(item.description, 600)
          : "";
        if (name || description) {
          categories[source.id] = {
            ...(name ? { name } : {}),
            ...(description ? { description } : {}),
          };
        }
      }
    }

    return {
      ...(slogan ? { slogan } : {}),
      menus,
      categories,
    };
  }

  private async translateProductChunk(
    restaurantName: string,
    targetLocale: TargetLocaleCode,
    chunk: MenuTranslationRequest["products"],
    systemInstruction: string,
  ): Promise<Record<string, ProductLocalizedFields>> {
    const payload = {
      products: chunk.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        variations: product.variations.map((v) => ({
          id: v.id,
          label: v.label,
        })),
        optionGroups: product.optionGroups.map((group) => ({
          id: group.id,
          name: group.name,
          options: group.options.map((opt) => ({
            id: opt.id,
            label: opt.label,
          })),
        })),
      })),
    };

    const prompt = [
      `Restoran: ${restaurantName}`,
      `Hedef dil: ${SUPPORTED_LOCALES[targetLocale].labelTr} (${targetLocale})`,
      "Aşağıdaki JSON içindeki ürünleri, porsiyon varyasyonlarını ve ek opsiyon grup/seçenek adlarını çevir. Tüm `id` değerlerini birebir koru:",
      JSON.stringify(payload),
    ].join("\n\n");

    const raw = await this.generateStructuredJson(
      systemInstruction,
      prompt,
      PRODUCTS_TRANSLATION_SCHEMA,
    );

    if (!isRecord(raw) || !Array.isArray(raw.products)) {
      throw new ValidationError("AI ürün çeviri çıktısı geçersiz biçimde döndü.");
    }

    const sourceMap = new Map(chunk.map((item) => [item.id, item]));
    const translatedProducts: Record<string, ProductLocalizedFields> = {};

    for (const rawProduct of raw.products) {
      if (!isRecord(rawProduct) || typeof rawProduct.id !== "string") {
        continue;
      }
      const source = sourceMap.get(rawProduct.id);
      if (!source) {
        continue;
      }

      const name = clampString(rawProduct.name, 120);
      const description = source.description.trim()
        ? clampString(rawProduct.description, 600)
        : "";

      const allowedVariationIds = new Set(source.variations.map((v) => v.id));
      const variationLabels: Record<string, string> = {};
      if (Array.isArray(rawProduct.variations)) {
        for (const rawVar of rawProduct.variations) {
          if (!isRecord(rawVar) || typeof rawVar.id !== "string") {
            continue;
          }
          if (!allowedVariationIds.has(rawVar.id)) {
            continue;
          }
          const label = clampString(rawVar.label, 80);
          if (label) {
            variationLabels[rawVar.id] = label;
          }
        }
      }

      const allowedGroupIds = new Set(source.optionGroups.map((g) => g.id));
      const optionIdsByGroup = new Map(
        source.optionGroups.map((g) => [
          g.id,
          new Set(g.options.map((o) => o.id)),
        ]),
      );
      const optionGroupNames: Record<string, string> = {};
      const optionItemNames: Record<string, string> = {};

      if (Array.isArray(rawProduct.optionGroups)) {
        for (const rawGroup of rawProduct.optionGroups) {
          if (!isRecord(rawGroup) || typeof rawGroup.id !== "string") {
            continue;
          }
          if (!allowedGroupIds.has(rawGroup.id)) {
            continue;
          }
          const groupName = clampString(rawGroup.name, 80);
          if (groupName) {
            optionGroupNames[rawGroup.id] = groupName;
          }

          const allowedOptionIds = optionIdsByGroup.get(rawGroup.id);
          if (allowedOptionIds && Array.isArray(rawGroup.options)) {
            for (const rawOpt of rawGroup.options) {
              if (!isRecord(rawOpt) || typeof rawOpt.id !== "string") {
                continue;
              }
              if (!allowedOptionIds.has(rawOpt.id)) {
                continue;
              }
              const optLabel = clampString(rawOpt.label, 80);
              if (optLabel) {
                optionItemNames[rawOpt.id] = optLabel;
              }
            }
          }
        }
      }

      const fields: ProductLocalizedFields = {};
      if (name) {
        fields.name = name;
      }
      if (description) {
        fields.description = description;
      }
      if (Object.keys(variationLabels).length > 0) {
        fields.variationLabels = variationLabels;
      }
      if (Object.keys(optionGroupNames).length > 0) {
        fields.optionGroupNames = optionGroupNames;
      }
      if (Object.keys(optionItemNames).length > 0) {
        fields.optionItemNames = optionItemNames;
      }

      if (Object.keys(fields).length > 0) {
        translatedProducts[source.id] = fields;
      }
    }

    return translatedProducts;
  }

  async translateBundle(
    input: MenuTranslationRequest,
  ): Promise<LocaleTranslationBundle> {
    const systemInstruction = buildSystemInstruction(input.targetLocale);

    const productChunks: Array<MenuTranslationRequest["products"]> = [];
    for (
      let index = 0;
      index < input.products.length;
      index += PRODUCT_CHUNK_SIZE
    ) {
      productChunks.push(
        input.products.slice(index, index + PRODUCT_CHUNK_SIZE),
      );
    }

    const [structureResult, productChunkResults] = await Promise.all([
      this.translateStructure(input, systemInstruction),
      runWithConcurrency(
        productChunks,
        MAX_PRODUCT_CHUNK_CONCURRENCY,
        (chunk) =>
          this.translateProductChunk(
            input.restaurantName,
            input.targetLocale,
            chunk,
            systemInstruction,
          ),
      ),
    ]);

    const products: Record<string, ProductLocalizedFields> = {};
    for (const chunkResult of productChunkResults) {
      Object.assign(products, chunkResult);
    }

    return {
      ...(structureResult.slogan ? { slogan: structureResult.slogan } : {}),
      menus: structureResult.menus,
      categories: structureResult.categories,
      products,
    };
  }
}
