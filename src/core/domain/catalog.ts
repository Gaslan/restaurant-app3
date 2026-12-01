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
  {
    key: "gluten",
    code: "TGK-01",
    label: "Gluten İçeren Tahıllar",
    description: "Buğday, çavdar, arpa, yulaf, kılçıksız buğday ve ürünleri",
  },
  {
    key: "crustaceans",
    code: "TGK-02",
    label: "Kabuklular",
    description: "Karides, yengeç, ıstakoz, kerevit ve ürünleri",
  },
  {
    key: "eggs",
    code: "TGK-03",
    label: "Yumurta",
    description: "Yumurta ve yumurta içeren ürünler",
  },
  {
    key: "fish",
    code: "TGK-04",
    label: "Balık",
    description: "Balık ve balık bazlı soslar, ürünler",
  },
  {
    key: "peanuts",
    code: "TGK-05",
    label: "Yer Fıstığı",
    description: "Yer fıstığı, fıstık ezmesi ve yağları",
  },
  {
    key: "soybeans",
    code: "TGK-06",
    label: "Soya Fasulyesi",
    description: "Soya sosu, tofu, lesitin ve soya ürünleri",
  },
  {
    key: "milk",
    code: "TGK-07",
    label: "Süt ve Süt Ürünleri (Laktoz)",
    description: "Süt, peynir, tereyağı, krema, yoğurt ve laktoz",
  },
  {
    key: "tree_nuts",
    code: "TGK-08",
    label: "Sert Kabuklu Meyveler",
    description: "Badem, fındık, ceviz, kaju, Antep fıstığı, pikan ve ürünleri",
  },
  {
    key: "celery",
    code: "TGK-09",
    label: "Kereviz",
    description: "Kereviz sapı, kökü, tohumu ve ürünleri",
  },
  {
    key: "mustard",
    code: "TGK-10",
    label: "Hardal",
    description: "Hardal tohumu, hardal sosu ve ürünleri",
  },
  {
    key: "sesame",
    code: "TGK-11",
    label: "Susam Tohumu",
    description: "Susam, tahin, susam yağı ve ürünleri",
  },
  {
    key: "sulphites",
    code: "TGK-12",
    label: "Kükürt Dioksit ve Sülfitler",
    description: "10 mg/kg veya 10 mg/L üzeri sülfit içeren ürünler",
  },
  {
    key: "lupin",
    code: "TGK-13",
    label: "Acı Bakla",
    description: "Acı bakla (lüpen) unu ve ürünleri",
  },
  {
    key: "molluscs",
    code: "TGK-14",
    label: "Yumuşakçalar",
    description: "Midye, istiridye, kalamar, ahtapot ve ürünleri",
  },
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
