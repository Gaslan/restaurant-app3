import type { TargetLocaleCode } from "../domain/common";
import type {
  LocaleTranslationBundle,
  TranslatableCategoryItem,
  TranslatableMenuItem,
  TranslatableProductItem,
} from "../domain/translation";

export interface MenuTranslationRequest {
  restaurantName: string;
  targetLocale: TargetLocaleCode;
  slogan?: string;
  menus: Pick<TranslatableMenuItem, "id" | "name" | "description">[];
  categories: Pick<TranslatableCategoryItem, "id" | "name" | "description">[];
  products: Pick<
    TranslatableProductItem,
    "id" | "name" | "description" | "variations" | "optionGroups"
  >[];
}

export interface IMenuTranslatorService {
  translateBundle(
    input: MenuTranslationRequest,
  ): Promise<LocaleTranslationBundle>;
}
