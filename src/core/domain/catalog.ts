export const CURRENCY_CATALOG = [
  { code: "TRY", symbol: "₺", label: "Türk Lirası (TRY)" },
  { code: "USD", symbol: "$", label: "ABD Doları (USD)" },
  { code: "EUR", symbol: "€", label: "Euro (EUR)" },
  { code: "GBP", symbol: "£", label: "İngiliz Sterlini (GBP)" },
] as const;

export type CurrencyCode = (typeof CURRENCY_CATALOG)[number]["code"];

const CURRENCY_CODES: ReadonlySet<string> = new Set(
  CURRENCY_CATALOG.map((item) => item.code),
);

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && CURRENCY_CODES.has(value);
}

/**
 * Türk Gıda Kodeksi Gıda Etiketleme ve Tüketicileri Bilgilendirme Yönetmeliği
 * Ek-1 kapsamındaki 14 zorunlu alerjen maddesi.
 */
export const TGK_ALLERGENS = [
  { key: "gluten", label: "Gluten İçeren Tahıllar" },
  { key: "crustaceans", label: "Kabuklular" },
  { key: "eggs", label: "Yumurta" },
  { key: "fish", label: "Balık" },
  { key: "peanuts", label: "Yer Fıstığı" },
  { key: "soybeans", label: "Soya Fasulyesi" },
  { key: "milk", label: "Süt ve Süt Ürünleri (Laktoz)" },
  { key: "tree_nuts", label: "Sert Kabuklu Meyveler (Fındık, Badem, Ceviz vb.)" },
  { key: "celery", label: "Kereviz" },
  { key: "mustard", label: "Hardal" },
  { key: "sesame", label: "Susam Tohumu" },
  { key: "sulphites", label: "Kükürt Dioksit ve Sülfitler" },
  { key: "lupin", label: "Acı Bakla" },
  { key: "molluscs", label: "Yumuşakçalar" },
] as const;

export type AllergenKey = (typeof TGK_ALLERGENS)[number]["key"];

const ALLERGEN_KEYS: ReadonlySet<string> = new Set(
  TGK_ALLERGENS.map((item) => item.key),
);

export function isAllergenKey(value: unknown): value is AllergenKey {
  return typeof value === "string" && ALLERGEN_KEYS.has(value);
}

export const DIETARY_NOTICES = [
  { key: "vegetarian", label: "Vejetaryen" },
  { key: "vegan", label: "Vegan" },
  { key: "gluten_free", label: "Glutensiz" },
  { key: "dairy_free", label: "Sütsüz" },
  { key: "sugar_free", label: "Şekersiz" },
  { key: "spicy", label: "Acılı" },
  { key: "extra_spicy", label: "Çok Acılı" },
  { key: "contains_alcohol", label: "Alkol İçerir" },
  { key: "halal", label: "Helal" },
] as const;

export type DietaryNoticeKey = (typeof DIETARY_NOTICES)[number]["key"];

const DIETARY_KEYS: ReadonlySet<string> = new Set(
  DIETARY_NOTICES.map((item) => item.key),
);

export function isDietaryNoticeKey(value: unknown): value is DietaryNoticeKey {
  return typeof value === "string" && DIETARY_KEYS.has(value);
}

export const PRODUCT_TAGS = [
  { key: "best_seller", label: "Çok Satan" },
  { key: "chefs_choice", label: "Şefin Seçimi" },
  { key: "budget_friendly", label: "Ekonomik" },
  { key: "new_item", label: "Yeni" },
  { key: "signature", label: "İmza Lezzet" },
  { key: "seasonal", label: "Mevsimlik" },
  { key: "homemade", label: "Ev Yapımı" },
] as const;

export type ProductTagKey = (typeof PRODUCT_TAGS)[number]["key"];

const PRODUCT_TAG_KEYS: ReadonlySet<string> = new Set(
  PRODUCT_TAGS.map((item) => item.key),
);

export function isProductTagKey(value: unknown): value is ProductTagKey {
  return typeof value === "string" && PRODUCT_TAG_KEYS.has(value);
}
