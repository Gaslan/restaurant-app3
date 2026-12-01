export const SUPPORTED_CURRENCIES = ["TRY", "USD", "EUR", "GBP"] as const;

export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

const DEFAULT_CURRENCY: CurrencyCode = "TRY";

const CURRENCY_SYMBOL_MAP: Record<CurrencyCode, string> = {
  TRY: "₺",
  USD: "$",
  EUR: "€",
  GBP: "£",
};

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
 * Verilen tutarı para birimi sembolü olmadan Türkçe sayı biçimiyle (örn. 45,00) döndürür.
 */
export function formatPriceAmount(amount: number): string {
  return new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Verilen tutarı restoranın para birimine göre Türkçe yerel ayarlarla biçimlendirir.
 * Desteklenmeyen veya geçersiz para birimi kodlarında güvenli olarak TRY kullanır.
 */
export function formatPrice(amount: number, currency: string): string {
  const safeCurrency = isSupportedCurrency(currency) ? currency : DEFAULT_CURRENCY;

  try {
    return new Intl.NumberFormat("tr-TR", {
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
