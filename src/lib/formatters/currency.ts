import type { LocaleCode } from "@/core/domain";

export const SUPPORTED_CURRENCIES = ["TRY", "USD", "EUR", "GBP"] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

const DEFAULT_CURRENCY: CurrencyCode = "TRY";

const CURRENCY_SYMBOL_MAP: Record<CurrencyCode, string> = {
  TRY: "₺",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

const INTL_LOCALE_MAP: Record<LocaleCode, string> = {
  tr: "tr-TR",
  en: "en-US",
  de: "de-DE",
  ar: "ar-EG-u-nu-latn",
  ru: "ru-RU",
};

function resolveIntlLocale(locale?: LocaleCode): string {
  return locale ? INTL_LOCALE_MAP[locale] : "tr-TR";
}

function isSupportedCurrency(currency: string): currency is CurrencyCode {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(currency);
}

export function getCurrencySymbol(currency: string): string {
  const safeCurrency = isSupportedCurrency(currency)
    ? currency
    : DEFAULT_CURRENCY;
  return CURRENCY_SYMBOL_MAP[safeCurrency];
}

/**
 * Verilen tutarı para birimi sembolü olmadan seçili yerel ayarla (örn. 45,00) döndürür.
 */
export function formatPriceAmount(
  amount: number,
  locale?: LocaleCode,
): string {
  return new Intl.NumberFormat(resolveIntlLocale(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Verilen tutarı restoranın para birimine ve seçili yerel ayara göre biçimlendirir.
 * Desteklenmeyen veya geçersiz para birimi kodlarında güvenli olarak TRY kullanır.
 */
export function formatPrice(
  amount: number,
  currency: string,
  locale?: LocaleCode,
): string {
  const safeCurrency = isSupportedCurrency(currency) ? currency : DEFAULT_CURRENCY;
  const intlLocale = resolveIntlLocale(locale);

  try {
    return new Intl.NumberFormat(intlLocale, {
      style: "currency",
      currency: safeCurrency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: DEFAULT_CURRENCY,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
}
