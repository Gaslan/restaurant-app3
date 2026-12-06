"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Info, SearchX, UtensilsCrossed } from "lucide-react";
import type {
  PublicMenuPageData,
  PublicProductDto,
} from "@/application/services/public-qr.service";
import { ImagePlaceholder } from "@/components/qr/image-placeholder";
import { MenuFilterControls } from "@/components/qr/menu-filter-controls";
import { ProductDetailViewer } from "@/components/qr/product-detail-viewer";
import { getRestaurantInitials } from "@/components/qr/qr-brand-provider";
import { QrLanguageSwitcher } from "@/components/qr/qr-language-switcher";
import { RestaurantInfoSheet } from "@/components/qr/restaurant-info-sheet";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { AllergenKey, DietaryNoticeKey } from "@/core/domain";
import { trackProductOpen } from "@/lib/analytics/qr-tracker-client";
import { formatPrice } from "@/lib/formatters/currency";
import { buildQrHref, getQrDictionary } from "@/lib/i18n/qr-locales";
import { normalizeTurkishText } from "@/lib/search/turkish-normalize";
import { cn } from "@/lib/utils";

function getDisplayPriceInfo(product: PublicProductDto): {
  amount: number;
  hasStartingPrefix: boolean;
} {
  if (product.variations.length === 0) {
    return { amount: product.price, hasStartingPrefix: false };
  }

  let minPrice = product.variations[0].price;
  for (let index = 1; index < product.variations.length; index += 1) {
    if (product.variations[index].price < minPrice) {
      minPrice = product.variations[index].price;
    }
  }

  return { amount: minPrice, hasStartingPrefix: true };
}

interface PublicMenuViewProps {
  data: PublicMenuPageData;
}

export function PublicMenuView({ data }: PublicMenuViewProps) {
  const router = useRouter();
  const { restaurant, menus, activeMenu, categories } = data;
  const { activeLocale, dir, enabledLocales } = restaurant;
  const dict = getQrDictionary(activeLocale);
  const welcomeHref = buildQrHref(`/qr/${restaurant.slug}`, activeLocale);

  const [selectedProduct, setSelectedProduct] =
    useState<PublicProductDto | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [excludedAllergens, setExcludedAllergens] = useState<AllergenKey[]>([]);
  const [requiredDietary, setRequiredDietary] = useState<DietaryNoticeKey[]>(
    [],
  );
  const [activeCategoryId, setActiveCategoryId] = useState<string>(
    categories[0]?.id ?? "",
  );
  const [pressedProductId, setPressedProductId] = useState<string | null>(null);

  useEffect(() => {
    if (pressedProductId === null) return;

    const handleScroll = () => {
      setPressedProductId(null);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pressedProductId]);

  const isProgrammaticScrollRef = useRef(false);
  const scrollResetTimerRef = useRef<number | null>(null);
  const pillRefsMap = useRef<Map<string, HTMLButtonElement>>(new Map());

  const handleToggleAllergen = useCallback((key: AllergenKey) => {
    setExcludedAllergens((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }, []);

  const handleToggleDietary = useCallback((key: DietaryNoticeKey) => {
    setRequiredDietary((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  }, []);

  const handleClearFilters = useCallback(() => {
    setExcludedAllergens([]);
    setRequiredDietary([]);
  }, []);

  const handleClearAll = useCallback(() => {
    setSearchQuery("");
    setExcludedAllergens([]);
    setRequiredDietary([]);
  }, []);

  const filteredCategories = useMemo(() => {
    const normalizedQuery = normalizeTurkishText(searchQuery);
    const hasQuery = normalizedQuery.length > 0;
    const hasAllergenFilter = excludedAllergens.length > 0;
    const hasDietaryFilter = requiredDietary.length > 0;

    if (!hasQuery && !hasAllergenFilter && !hasDietaryFilter) {
      return categories;
    }

    const excludedSet = new Set(excludedAllergens);

    return categories
      .map((category) => {
        const matchedProducts = category.products.filter((product) => {
          if (
            hasAllergenFilter &&
            product.allergenKeys.some((key) => excludedSet.has(key))
          ) {
            return false;
          }

          if (
            hasDietaryFilter &&
            !requiredDietary.every((key) => product.dietaryKeys.includes(key))
          ) {
            return false;
          }

          if (hasQuery) {
            const matchesName = normalizeTurkishText(product.name).includes(
              normalizedQuery,
            );
            const matchesOriginalName = product.originalName
              ? normalizeTurkishText(product.originalName).includes(
                  normalizedQuery,
                )
              : false;
            const matchesDescription = normalizeTurkishText(
              product.description,
            ).includes(normalizedQuery);
            const matchesVariation = product.variations.some((variation) =>
              normalizeTurkishText(variation.label).includes(normalizedQuery),
            );
            if (
              !matchesName &&
              !matchesOriginalName &&
              !matchesDescription &&
              !matchesVariation
            ) {
              return false;
            }
          }

          return true;
        });

        if (matchedProducts.length === 0) {
          return null;
        }

        return {
          ...category,
          products: matchedProducts,
        };
      })
      .filter(
        (category): category is NonNullable<typeof category> =>
          category !== null,
      );
  }, [categories, excludedAllergens, requiredDietary, searchQuery]);

  const matchedProductCount = useMemo(
    () =>
      filteredCategories.reduce(
        (sum, category) => sum + category.products.length,
        0,
      ),
    [filteredCategories],
  );

  const resolvedActiveCategoryId = filteredCategories.some(
    (category) => category.id === activeCategoryId,
  )
    ? activeCategoryId
    : (filteredCategories[0]?.id ?? "");

  useEffect(() => {
    if (filteredCategories.length === 0) return;

    const sectionElements = filteredCategories
      .map((category) => document.getElementById(`category-${category.id}`))
      .filter((element): element is HTMLElement => element !== null);

    if (sectionElements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScrollRef.current) return;

        const visibleEntries = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        const topEntry = visibleEntries[0];
        if (!topEntry) return;

        const nextId = topEntry.target.id.replace(/^category-/, "");
        if (!nextId) return;

        setActiveCategoryId(nextId);

        const pill = pillRefsMap.current.get(nextId);
        if (pill) {
          pill.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "center",
          });
        }
      },
      {
        rootMargin: "-120px 0px -60% 0px",
        threshold: 0,
      },
    );

    for (const element of sectionElements) {
      observer.observe(element);
    }

    return () => {
      observer.disconnect();
    };
  }, [filteredCategories]);

  useEffect(() => {
    return () => {
      if (scrollResetTimerRef.current !== null) {
        window.clearTimeout(scrollResetTimerRef.current);
      }
    };
  }, []);

  function handleCategoryClick(categoryId: string) {
    setActiveCategoryId(categoryId);
    isProgrammaticScrollRef.current = true;

    if (scrollResetTimerRef.current !== null) {
      window.clearTimeout(scrollResetTimerRef.current);
    }

    scrollResetTimerRef.current = window.setTimeout(() => {
      isProgrammaticScrollRef.current = false;
      scrollResetTimerRef.current = null;
    }, 750);

    const section = document.getElementById(`category-${categoryId}`);
    if (section) {
      section.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }

    const pill = pillRefsMap.current.get(categoryId);
    if (pill) {
      pill.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: "var(--brand-bg)",
          borderColor: "var(--brand-border)",
        }}
      >
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between gap-2 px-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href={welcomeHref}
              aria-label={dict.backToWelcome}
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border transition-opacity hover:opacity-75 focus-visible:ring-2 focus-visible:outline-none"
              style={{
                borderColor: "var(--brand-border)",
                backgroundColor: "var(--brand-surface)",
              }}
            >
              <ArrowLeft className="size-4 rtl:rotate-180" />
            </Link>

            <Link
              href={welcomeHref}
              className="flex min-w-0 items-center gap-2.5 focus-visible:outline-none"
            >
              {restaurant.logoUrl ? (
                <div className="relative size-8 shrink-0 overflow-hidden rounded-lg border border-border bg-card">
                  <Image
                    src={restaurant.logoUrl}
                    alt={restaurant.name}
                    fill
                    sizes="32px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-xs font-bold tracking-tight"
                  style={{
                    backgroundColor: "var(--brand-primary)",
                    color: "var(--brand-on-primary)",
                  }}
                >
                  {getRestaurantInitials(restaurant.name)}
                </div>
              )}

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight">
                  {restaurant.name}
                </p>
                <p
                  className="truncate text-xs leading-tight"
                  style={{ color: "var(--brand-muted-fg)" }}
                >
                  {activeMenu.name}
                </p>
              </div>
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {menus.length > 1 ? (
              <Select
                value={activeMenu.id}
                onValueChange={(nextMenuId) => {
                  if (
                    typeof nextMenuId === "string" &&
                    nextMenuId !== activeMenu.id
                  ) {
                    router.push(
                      buildQrHref(
                        `/qr/${restaurant.slug}/${nextMenuId}`,
                        activeLocale,
                      ),
                    );
                  }
                }}
              >
                <SelectTrigger
                  size="sm"
                  aria-label={dict.switchMenuLabel}
                  className="max-w-32 rounded-full sm:max-w-47.5"
                  style={{
                    borderColor: "var(--brand-border)",
                    backgroundColor: "var(--brand-surface)",
                    color: "var(--brand-fg)",
                  }}
                >
                  <SelectValue>{activeMenu.name}</SelectValue>
                </SelectTrigger>
                <SelectContent align="end" dir={dir} className="shadow-none">
                  {menus.map((menu) => (
                    <SelectItem key={menu.id} value={menu.id}>
                      {menu.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}

            <QrLanguageSwitcher
              activeLocale={activeLocale}
              enabledLocales={enabledLocales}
              dir={dir}
            />

            <button
              type="button"
              onClick={() => setInfoOpen(true)}
              aria-label={dict.restaurantInfoButton}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-opacity hover:opacity-80 focus-visible:ring-2 focus-visible:outline-none sm:px-3"
              style={{
                borderColor: "var(--brand-border)",
                backgroundColor: "var(--brand-surface)",
                color: "var(--brand-fg)",
              }}
            >
              <Info className="size-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {dict.restaurantInfoButton}
              </span>
            </button>
          </div>
        </div>
      </header>

      {filteredCategories.length > 0 ? (
        <nav
          aria-label={dict.menuCategoriesAriaLabel}
          className="sticky top-14 z-20 border-b backdrop-blur-md"
          style={{
            backgroundColor: "var(--brand-bg)",
            borderColor: "var(--brand-border)",
          }}
        >
          <div className="mx-auto flex max-w-4xl items-center gap-2 overflow-x-auto px-3 py-2.5 no-scrollbar sm:px-5">
            {filteredCategories.map((category) => {
              const isSelected = resolvedActiveCategoryId === category.id;

              return (
                <button
                  key={category.id}
                  ref={(node) => {
                    if (node) {
                      pillRefsMap.current.set(category.id, node);
                    } else {
                      pillRefsMap.current.delete(category.id);
                    }
                  }}
                  type="button"
                  onClick={() => handleCategoryClick(category.id)}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:ring-2 focus-visible:outline-none sm:text-sm",
                    !isSelected && "hover:opacity-80",
                  )}
                  style={
                    isSelected
                      ? {
                          backgroundColor: "var(--brand-primary)",
                          color: "var(--brand-on-primary)",
                          borderColor: "var(--brand-primary)",
                        }
                      : {
                          backgroundColor: "var(--brand-surface)",
                          color: "var(--brand-fg)",
                          borderColor: "var(--brand-border)",
                        }
                  }
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </nav>
      ) : null}

      <main className="mx-auto w-full max-w-4xl flex-1 px-3 py-6 sm:px-5 sm:py-8">
        <div className="mb-6 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {activeMenu.name}
          </h1>
          {activeMenu.description ? (
            <p
              className="max-w-2xl text-sm leading-relaxed"
              style={{ color: "var(--brand-muted-fg)" }}
            >
              {activeMenu.description}
            </p>
          ) : null}
        </div>

        {categories.length > 0 ? (
          <MenuFilterControls
            locale={activeLocale}
            dir={dir}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            excludedAllergens={excludedAllergens}
            onToggleAllergen={handleToggleAllergen}
            requiredDietary={requiredDietary}
            onToggleDietary={handleToggleDietary}
            onClearFilters={handleClearFilters}
            onClearAll={handleClearAll}
            matchedProductCount={matchedProductCount}
          />
        ) : null}

        {categories.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center"
            style={{
              borderColor: "var(--brand-border)",
              backgroundColor: "var(--brand-surface)",
            }}
          >
            <div
              className="mb-3 flex size-12 items-center justify-center rounded-full"
              style={{ backgroundColor: "var(--brand-surface-subtle)" }}
            >
              <UtensilsCrossed className="size-5 opacity-60" />
            </div>
            <p className="text-sm font-medium">{dict.noProductsInMenu}</p>
            <Link
              href={welcomeHref}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--brand-on-primary)",
              }}
            >
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              <span>{dict.backToWelcome}</span>
            </Link>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center rounded-2xl border px-6 py-14 text-center"
            style={{
              borderColor: "var(--brand-border)",
              backgroundColor: "var(--brand-surface)",
            }}
          >
            <div
              className="mb-3 flex size-12 items-center justify-center rounded-full"
              style={{ backgroundColor: "var(--brand-surface-subtle)" }}
            >
              <SearchX className="size-5 opacity-60" />
            </div>
            <p className="max-w-sm text-sm font-medium">
              {dict.filterEmptyTitle}
            </p>
            <button
              type="button"
              onClick={handleClearAll}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:outline-none"
              style={{
                backgroundColor: "var(--brand-primary)",
                color: "var(--brand-on-primary)",
              }}
            >
              <span>{dict.filterEmptyAction}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-10">
            {filteredCategories.map((category) => (
              <section
                key={category.id}
                id={`category-${category.id}`}
                className="scroll-mt-32 md:space-y-4"
              >
                <div
                  className="flex items-center gap-3.5 border-b pb-3"
                  style={{ borderColor: "var(--brand-border)" }}
                >
                  {category.imageUrl ? (
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-muted sm:size-14">
                      <Image
                        src={category.imageUrl}
                        alt={category.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                  ) : null}
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-lg font-bold tracking-tight sm:text-xl">
                      {category.name}
                    </h2>
                    {category.description ? (
                      <p
                        className="text-xs leading-relaxed sm:text-sm"
                        style={{ color: "var(--brand-muted-fg)" }}
                      >
                        {category.description}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 md:gap-4">
                  {category.products.map((product) => {
                    const priceInfo = getDisplayPriceInfo(product);
                    const formattedPrice = formatPrice(
                      priceInfo.amount,
                      restaurant.currency,
                      activeLocale,
                    );

                    return (
                      <button
                        key={product.id}
                        type="button"
                        onPointerDown={() => setPressedProductId(product.id)}
                        onPointerUp={() => setPressedProductId(null)}
                        onPointerCancel={() => setPressedProductId(null)}
                        onPointerLeave={() => setPressedProductId(null)}
                        onClick={() => {
                          setSelectedProduct(product);
                          trackProductOpen(restaurant.slug, product.id);
                        }}
                        className={cn(
                          "group relative flex w-full cursor-pointer rounded-none border-b border-(--brand-border) bg-transparent px-0 py-4 text-start transition-colors last:border-b-0 focus-visible:ring-2 focus-visible:outline-none md:rounded-2xl md:border-0 md:p-4 md:last:border-b-0",
                          product.isSoldOut ? "opacity-75" : "",
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 hidden rounded-2xl border border-(--brand-border) bg-(--brand-surface) transition-[transform,background-color,border-radius] duration-200 ease-out md:block md:group-hover:scale-[1.02] md:group-hover:rounded-xl md:group-hover:bg-(--brand-surface-hover)"
                        />
                        <div
                          className={cn(
                            "relative z-10 flex w-full items-stretch justify-between gap-3.5 transition-transform duration-150 ease-out",
                            pressedProductId === product.id
                              ? "max-md:scale-[0.98]"
                              : "",
                          )}
                        >
                        <div
                          className={cn(
                            "flex min-w-0 flex-1 flex-col gap-2.5",
                            product.description
                              ? "justify-between"
                              : "justify-start md:justify-between",
                          )}
                        >
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-base font-semibold leading-snug tracking-tight">
                                {product.name}
                              </h3>
                              {product.isSoldOut ? (
                                <Badge
                                  variant="destructive"
                                  className="px-2 py-0.5 text-[11px]"
                                >
                                  {dict.soldOutBadge}
                                </Badge>
                              ) : null}
                            </div>

                            {product.description ? (
                              <p
                                className="line-clamp-2 text-xs leading-relaxed sm:text-sm"
                                style={{ color: "var(--brand-muted-fg)" }}
                              >
                                {product.description}
                              </p>
                            ) : null}

                            {product.tagKeys.length > 0 ? (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {product.tagKeys.map((tagKey) => {
                                  const label = dict.tags[tagKey];
                                  if (!label) return null;
                                  return (
                                    <span
                                      key={tagKey}
                                      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium"
                                      style={{
                                        backgroundColor:
                                          "var(--brand-surface-subtle)",
                                        color: "var(--brand-fg)",
                                      }}
                                    >
                                      {label}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>

                          <div className="flex items-baseline gap-1 pt-0.5">
                            <span
                              className="text-sm font-bold tabular-nums sm:text-base"
                              style={{
                                color: product.isSoldOut
                                  ? "var(--brand-muted-fg)"
                                  : "var(--brand-primary)",
                              }}
                            >
                              {formattedPrice}
                            </span>
                            {priceInfo.hasStartingPrefix ? (
                              <span
                                className="text-xs font-medium"
                                style={{ color: "var(--brand-muted-fg)" }}
                              >
                                {dict.startingFromSuffix}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div
                          className="relative size-24 shrink-0 self-center overflow-hidden rounded-xl border sm:size-28"
                          style={{
                            borderColor: "var(--brand-border)",
                            backgroundColor: "var(--brand-surface-subtle)",
                          }}
                        >
                          {product.imageUrl ? (
                            <Image
                              src={product.imageUrl}
                              alt={product.name}
                              fill
                              loading="lazy"
                              sizes="112px"
                              className={cn(
                                "object-cover",
                                product.isSoldOut ? "grayscale-45" : "",
                              )}
                            />
                          ) : (
                            <ImagePlaceholder iconClassName="size-6 sm:size-7" />
                          )}
                        </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>

      <footer
        className="border-t py-5 text-center text-xs"
        style={{
          borderColor: "var(--brand-border)",
          color: "var(--brand-muted-fg)",
        }}
      >
        {dict.poweredBy}
      </footer>

      <ProductDetailViewer
        product={selectedProduct}
        currency={restaurant.currency}
        branding={restaurant.branding}
        locale={activeLocale}
        dir={dir}
        onClose={() => setSelectedProduct(null)}
      />

      <RestaurantInfoSheet
        restaurant={restaurant}
        locale={activeLocale}
        open={infoOpen}
        onOpenChange={setInfoOpen}
      />
    </div>
  );
}
