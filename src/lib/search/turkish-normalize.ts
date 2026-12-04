const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: "c",
  ğ: "g",
  ı: "i",
  ö: "o",
  ş: "s",
  ü: "u",
};

const TURKISH_CHAR_REGEX = /[çğıöşü]/g;
const COMBINING_DIACRITICS_REGEX = /[\u0300-\u036f]/g;

/**
 * Türkçe büyük/küçük harf dönüşümünü (`İ -> i`, `I -> ı`) koruyarak
 * arama eşleştirmesi için diakritiksiz, küçük harfli metin üretir.
 */
export function normalizeTurkishText(value: string): string {
  if (!value) {
    return "";
  }

  return value
    .toLocaleLowerCase("tr-TR")
    .replace(TURKISH_CHAR_REGEX, (char) => TURKISH_CHAR_MAP[char] ?? char)
    .normalize("NFD")
    .replace(COMBINING_DIACRITICS_REGEX, "")
    .trim();
}
