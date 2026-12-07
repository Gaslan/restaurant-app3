"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CopyCheck,
  Eye,
  EyeOff,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mail,
  MapPin,
  Maximize2,
  Palette,
  PanelTop,
  Phone,
  Plus,
  Save,
  Share2,
  Star,
  Store,
  Trash2,
  Wifi,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkSlugAvailabilityAction,
  updateRestaurantSettingsAction,
} from "@/actions/restaurant.actions";
import type {
  DailyWorkingHoursInput,
  UpdateRestaurantWorkingHoursInput,
} from "@/application/validators/restaurant.schema";
import { DeleteRestaurantDangerZone } from "@/components/dashboard/delete-restaurant-danger-zone";
import { ImageUploadField } from "@/components/dashboard/image-upload-field";
import {
  LocationMapPicker,
  type LocationCoordinates,
} from "@/components/dashboard/location-map-picker";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  CURRENCY_CATALOG,
  DAYS_OF_WEEK,
  isCurrencyCode,
  type CoverImageDisplayMode,
  type CurrencyCode,
  type DayOfWeek,
  type ImageAsset,
  type Restaurant,
} from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

const BRAND_COLOR_PRESETS = [
  {
    name: "Kömür & Kehribar",
    primaryColor: "#18181b",
    accentColor: "#d97706",
    backgroundColor: "#ffffff",
  },
  {
    name: "Espresso & Bakır",
    primaryColor: "#291c14",
    accentColor: "#b45309",
    backgroundColor: "#faf7f2",
  },
  {
    name: "Orman & Zeytin",
    primaryColor: "#14332a",
    accentColor: "#65a30d",
    backgroundColor: "#f7faf8",
  },
  {
    name: "Gece & Mercan",
    primaryColor: "#1e293b",
    accentColor: "#e11d48",
    backgroundColor: "#ffffff",
  },
] as const;

type SlugCheckStatus =
  | { state: "idle"; slug?: string }
  | { state: "checking"; slug: string }
  | { state: "available"; slug: string }
  | { state: "unavailable"; slug: string; reason: string };

function getContrastTextColor(hex: string): string {
  if (!HEX_COLOR_PATTERN.test(hex)) {
    return "#18181b";
  }
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#18181b" : "#ffffff";
}

function getRestaurantInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "R";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
}

function mapDomainWorkingHoursToForm(
  restaurant: Restaurant,
): UpdateRestaurantWorkingHoursInput {
  return {
    monday: {
      isClosed: !restaurant.workingHours.monday.isOpen,
      openTime: restaurant.workingHours.monday.openTime,
      closeTime: restaurant.workingHours.monday.closeTime,
    },
    tuesday: {
      isClosed: !restaurant.workingHours.tuesday.isOpen,
      openTime: restaurant.workingHours.tuesday.openTime,
      closeTime: restaurant.workingHours.tuesday.closeTime,
    },
    wednesday: {
      isClosed: !restaurant.workingHours.wednesday.isOpen,
      openTime: restaurant.workingHours.wednesday.openTime,
      closeTime: restaurant.workingHours.wednesday.closeTime,
    },
    thursday: {
      isClosed: !restaurant.workingHours.thursday.isOpen,
      openTime: restaurant.workingHours.thursday.openTime,
      closeTime: restaurant.workingHours.thursday.closeTime,
    },
    friday: {
      isClosed: !restaurant.workingHours.friday.isOpen,
      openTime: restaurant.workingHours.friday.openTime,
      closeTime: restaurant.workingHours.friday.closeTime,
    },
    saturday: {
      isClosed: !restaurant.workingHours.saturday.isOpen,
      openTime: restaurant.workingHours.saturday.openTime,
      closeTime: restaurant.workingHours.saturday.closeTime,
    },
    sunday: {
      isClosed: !restaurant.workingHours.sunday.isOpen,
      openTime: restaurant.workingHours.sunday.openTime,
      closeTime: restaurant.workingHours.sunday.closeTime,
    },
  };
}

interface ColorPickerFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

function ColorPickerField({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
}: ColorPickerFieldProps) {
  const safePickerValue = HEX_COLOR_PATTERN.test(value) ? value : "#18181b";

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={safePickerValue}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value.toLowerCase())}
          className="h-(--control-height) w-11 shrink-0 cursor-pointer rounded-lg border border-input bg-background p-1 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <Input
          id={id}
          type="text"
          value={value}
          disabled={disabled}
          maxLength={7}
          placeholder="#18181b"
          aria-invalid={Boolean(error)}
          onChange={(event) => onChange(event.target.value.toLowerCase())}
          className="font-mono text-sm"
        />
      </div>
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

interface TabProps {
  restaurant: Restaurant;
  onSaved: (updated: Restaurant) => void;
}

function GeneralTab({ restaurant, onSaved }: TabProps) {
  const router = useRouter();
  const [name, setName] = useState(restaurant.name);
  const [slug, setSlug] = useState(restaurant.slug);
  const [slogan, setSlogan] = useState(restaurant.description);
  const [currency, setCurrency] = useState<CurrencyCode>(restaurant.currency);
  const [isActive, setIsActive] = useState(restaurant.isActive);

  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [slugResult, setSlugResult] = useState<SlugCheckStatus | null>(null);
  const checkRequestIdRef = useRef(0);

  const trimmedSlug = slug.trim().toLowerCase();
  const isSlugModified = trimmedSlug !== restaurant.slug;

  useEffect(() => {
    if (!isSlugModified || trimmedSlug.length < 3) {
      checkRequestIdRef.current += 1;
      return;
    }

    const requestId = ++checkRequestIdRef.current;

    const timer = setTimeout(async () => {
      try {
        const result = await checkSlugAvailabilityAction(
          trimmedSlug,
          restaurant.id,
        );
        if (checkRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.success) {
          setSlugResult({ state: "idle", slug: trimmedSlug });
          return;
        }

        if (result.data.available) {
          setSlugResult({ state: "available", slug: trimmedSlug });
        } else {
          setSlugResult({
            state: "unavailable",
            slug: trimmedSlug,
            reason: result.data.reason ?? tr.onboarding.slugUnavailable,
          });
        }
      } catch {
        if (checkRequestIdRef.current === requestId) {
          setSlugResult({ state: "idle", slug: trimmedSlug });
        }
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [isSlugModified, restaurant.id, trimmedSlug]);

  const slugStatus: SlugCheckStatus =
    !isSlugModified || trimmedSlug.length < 3
      ? { state: "idle" }
      : slugResult && slugResult.slug === trimmedSlug
        ? slugResult
        : { state: "checking", slug: trimmedSlug };

  function clearError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFieldErrors({});

    try {
      const result = await updateRestaurantSettingsAction(restaurant.id, {
        section: "general",
        data: {
          name,
          slug,
          slogan,
          currency,
          isActive,
        },
      });

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      onSaved(result.data);
      toast.success(tr.settings.saveSuccess);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  const selectedCurrency = CURRENCY_CATALOG.find(
    (item) => item.code === currency,
  );

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <Card className="border border-border ring-0 shadow-none">
          <CardHeader>
            <CardTitle className="text-base">
              {tr.settings.general.sectionTitle}
            </CardTitle>
            <CardDescription>
              Restoran adı, dijital menü adresi ve temel işletme ayarları.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="settings-name">
                {tr.settings.general.nameLabel}
              </Label>
              <Input
                id="settings-name"
                value={name}
                maxLength={80}
                disabled={isSaving}
                aria-invalid={Boolean(fieldErrors.name?.length)}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError("name");
                }}
              />
              {fieldErrors.name?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.name[0]}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="settings-slug">
                {tr.settings.general.slugLabel}
              </Label>
              <Input
                id="settings-slug"
                value={slug}
                maxLength={60}
                disabled={isSaving}
                aria-invalid={
                  Boolean(fieldErrors.slug?.length) ||
                  slugStatus.state === "unavailable"
                }
                onChange={(event) => {
                  setSlug(event.target.value.toLowerCase());
                  clearError("slug");
                }}
                className="font-mono text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Globe className="size-3.5 shrink-0" />
                  <span>{tr.settings.general.slugPreviewLabel}:</span>
                  <code className="font-mono font-medium text-foreground">
                    /qr/{trimmedSlug || "..."}
                  </code>
                </div>

                {slugStatus.state === "checking" ? (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Loader2 className="size-3 animate-spin" />
                    {tr.onboarding.slugChecking}
                  </span>
                ) : null}

                {slugStatus.state === "available" ? (
                  <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" />
                    {tr.onboarding.slugAvailable}
                  </span>
                ) : null}

                {slugStatus.state === "unavailable" ? (
                  <span className="inline-flex items-center gap-1 font-medium text-destructive">
                    <AlertCircle className="size-3.5" />
                    {slugStatus.reason}
                  </span>
                ) : null}
              </div>

              {fieldErrors.slug?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.slug[0]}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="settings-slogan">
                  {tr.settings.general.sloganLabel}
                </Label>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {slogan.length}/160
                </span>
              </div>
              <Textarea
                id="settings-slogan"
                rows={2}
                maxLength={160}
                value={slogan}
                disabled={isSaving}
                placeholder={tr.onboarding.sloganPlaceholder}
                aria-invalid={Boolean(fieldErrors.slogan?.length)}
                onChange={(event) => {
                  setSlogan(event.target.value);
                  clearError("slogan");
                }}
                className="resize-none"
              />
              {fieldErrors.slogan?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.slogan[0]}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settings-currency">
                  {tr.settings.general.currencyLabel}
                </Label>
                <Select
                  value={currency}
                  disabled={isSaving}
                  onValueChange={(value) => {
                    if (typeof value === "string" && isCurrencyCode(value)) {
                      setCurrency(value);
                      clearError("currency");
                    }
                  }}
                >
                  <SelectTrigger id="settings-currency" className="w-full">
                    <SelectValue>
                      {selectedCurrency?.label ?? currency}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCY_CATALOG.map((item) => (
                      <SelectItem key={item.code} value={item.code}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {fieldErrors.currency?.[0] ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.currency[0]}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3.5 py-2.5">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="settings-active"
                    className="text-sm font-medium"
                  >
                    {tr.settings.general.isActiveLabel}
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    {tr.settings.general.isActiveHint}
                  </p>
                </div>
                <Switch
                  id="settings-active"
                  checked={isActive}
                  disabled={isSaving}
                  onCheckedChange={(checked) => setIsActive(checked)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            disabled={isSaving || slugStatus.state === "checking"}
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{tr.common.saving}</span>
              </>
            ) : (
              <>
                <Save className="size-4" />
                <span>{tr.settings.general.saveButton}</span>
              </>
            )}
          </Button>
        </div>
      </form>

      <DeleteRestaurantDangerZone
        restaurantId={restaurant.id}
        restaurantName={restaurant.name}
        restaurantSlug={restaurant.slug}
      />
    </div>
  );
}

function AppearanceTab({ restaurant, onSaved }: TabProps) {
  const router = useRouter();
  const [logo, setLogo] = useState<ImageAsset | null>(restaurant.logo);
  const [coverImage, setCoverImage] = useState<ImageAsset | null>(
    restaurant.coverImage,
  );
  const [coverImageDisplayMode, setCoverImageDisplayMode] =
    useState<CoverImageDisplayMode>(restaurant.branding.coverImageDisplayMode);
  const [primaryColor, setPrimaryColor] = useState(
    restaurant.branding.primaryColor,
  );
  const [accentColor, setAccentColor] = useState(
    restaurant.branding.accentColor,
  );
  const [backgroundColor, setBackgroundColor] = useState(
    restaurant.branding.backgroundColor,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function clearError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFieldErrors({});

    try {
      const result = await updateRestaurantSettingsAction(restaurant.id, {
        section: "branding",
        data: {
          logo,
          coverImage,
          coverImageDisplayMode,
          primaryColor,
          accentColor,
          backgroundColor,
        },
      });

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      onSaved(result.data);
      toast.success(tr.settings.saveSuccess);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  const previewPrimary = HEX_COLOR_PATTERN.test(primaryColor)
    ? primaryColor
    : "#18181b";
  const previewAccent = HEX_COLOR_PATTERN.test(accentColor)
    ? accentColor
    : "#d97706";
  const previewBg = HEX_COLOR_PATTERN.test(backgroundColor)
    ? backgroundColor
    : "#ffffff";
  const previewBgText = getContrastTextColor(previewBg);
  const previewAccentText = getContrastTextColor(previewAccent);
  const isFullscreenPreview =
    Boolean(coverImage) && coverImageDisplayMode === "fullscreen";
  const isTopCoverPreview =
    Boolean(coverImage) && coverImageDisplayMode === "top";
  const previewForegroundColor = isFullscreenPreview
    ? "#ffffff"
    : previewBgText;

  const displayModeOptions: ReadonlyArray<{
    value: CoverImageDisplayMode;
    title: string;
    description: string;
    icon: typeof PanelTop;
  }> = [
    {
      value: "top",
      title: tr.settings.branding.coverDisplayModes.top.title,
      description: tr.settings.branding.coverDisplayModes.top.description,
      icon: PanelTop,
    },
    {
      value: "fullscreen",
      title: tr.settings.branding.coverDisplayModes.fullscreen.title,
      description:
        tr.settings.branding.coverDisplayModes.fullscreen.description,
      icon: Maximize2,
    },
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card className="border border-border ring-0 shadow-none">
            <CardContent className="gap-6">
              <ImageUploadField
                restaurantId={restaurant.id}
                folder="logos"
                value={logo}
                onChange={(next) => {
                  setLogo(next);
                  clearError("logo");
                }}
                label={tr.settings.branding.logoLabel}
                description={tr.settings.branding.logoDescription}
                aspectRatio="square"
                objectFit="contain"
                disabled={isSaving}
              />
              {fieldErrors.logo?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.logo[0]}
                </p>
              ) : null}

              <Separator />

              <div className="space-y-4">
                <ImageUploadField
                  restaurantId={restaurant.id}
                  folder="covers"
                  value={coverImage}
                  onChange={(next) => {
                    setCoverImage(next);
                    clearError("coverImage");
                  }}
                  label={tr.settings.branding.coverImageLabel}
                  description={tr.settings.branding.coverImageDescription}
                  aspectRatio="wide"
                  objectFit="cover"
                  disabled={isSaving}
                />
                {fieldErrors.coverImage?.[0] ? (
                  <p className="text-xs text-destructive">
                    {fieldErrors.coverImage[0]}
                  </p>
                ) : null}

                <div className="space-y-2.5">
                  <div className="space-y-0.5">
                    <Label id="cover-display-mode-label">
                      {tr.settings.branding.coverDisplayModeLabel}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {tr.settings.branding.coverDisplayModeDescription}
                    </p>
                  </div>

                  <div
                    role="radiogroup"
                    aria-labelledby="cover-display-mode-label"
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    {displayModeOptions.map((option) => {
                      const isSelected = coverImageDisplayMode === option.value;
                      const OptionIcon = option.icon;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          disabled={isSaving}
                          onClick={() => {
                            setCoverImageDisplayMode(option.value);
                            clearError("coverImageDisplayMode");
                          }}
                          className={cn(
                            "flex flex-col gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60",
                            isSelected
                              ? "border-primary bg-primary/5"
                              : "border-border bg-card hover:border-foreground/25 hover:bg-muted/30",
                          )}
                        >
                          <div
                            aria-hidden="true"
                            className="relative h-24 w-full overflow-hidden rounded-lg border border-border bg-background"
                          >
                            {option.value === "top" ? (
                              <div className="flex h-full flex-col">
                                <div className="flex h-10 w-full items-center justify-center border-b border-border bg-muted">
                                  <ImageIcon className="size-4 text-muted-foreground" />
                                </div>
                                <div className="flex flex-1 flex-col items-center px-3 pb-2">
                                  <div className="-mt-3 relative z-10 size-5 rounded-md border border-border bg-card" />
                                  <div className="mt-1.5 h-1.5 w-14 rounded-full bg-foreground/25" />
                                  <div className="mt-2 h-2.5 w-full rounded bg-muted" />
                                </div>
                              </div>
                            ) : (
                              <div className="relative flex h-full flex-col items-center justify-center bg-foreground/10 p-3">
                                <Maximize2 className="absolute top-1.5 right-1.5 size-3 text-muted-foreground" />
                                <ImageIcon className="absolute bottom-1.5 left-1.5 size-3.5 text-muted-foreground/50" />
                                <div className="size-5 rounded-md border border-border bg-card" />
                                <div className="mt-1.5 h-1.5 w-14 rounded-full bg-foreground/45" />
                                <div className="mt-1 h-1 w-20 rounded-full bg-foreground/25" />
                                <div className="mt-2 h-2.5 w-24 rounded border border-border bg-card/90" />
                              </div>
                            )}
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                                <OptionIcon className="size-4 shrink-0" />
                                <span>{option.title}</span>
                              </span>
                              {isSelected ? (
                                <CheckCircle2 className="size-4 shrink-0 text-primary" />
                              ) : (
                                <span className="size-4 shrink-0 rounded-full border border-input" />
                              )}
                            </div>
                            <p className="text-xs leading-relaxed text-muted-foreground">
                              {option.description}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {!coverImage ? (
                    <p className="text-xs text-muted-foreground">
                      {tr.settings.branding.coverDisplayModeEmptyHint}
                    </p>
                  ) : null}

                  {fieldErrors.coverImageDisplayMode?.[0] ? (
                    <p className="text-xs text-destructive">
                      {fieldErrors.coverImageDisplayMode[0]}
                    </p>
                  ) : null}
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <Label>{tr.settings.branding.presetsLabel}</Label>
                <div className="flex flex-wrap gap-2">
                  {BRAND_COLOR_PRESETS.map((preset) => (
                    <Button
                      key={preset.name}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isSaving}
                      onClick={() => {
                        setPrimaryColor(preset.primaryColor);
                        setAccentColor(preset.accentColor);
                        setBackgroundColor(preset.backgroundColor);
                        clearError("primaryColor");
                        clearError("accentColor");
                        clearError("backgroundColor");
                      }}
                      className="gap-2"
                    >
                      <span className="flex items-center gap-1">
                        <span
                          className="size-3 rounded-full border"
                          style={{ backgroundColor: preset.primaryColor }}
                        />
                        <span
                          className="size-3 rounded-full border"
                          style={{ backgroundColor: preset.accentColor }}
                        />
                      </span>
                      <span>{preset.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <ColorPickerField
                  id="brand-primary-color"
                  label={tr.settings.branding.primaryColorLabel}
                  value={primaryColor}
                  disabled={isSaving}
                  error={fieldErrors.primaryColor?.[0]}
                  onChange={(next) => {
                    setPrimaryColor(next);
                    clearError("primaryColor");
                  }}
                />
                <ColorPickerField
                  id="brand-accent-color"
                  label={tr.settings.branding.accentColorLabel}
                  value={accentColor}
                  disabled={isSaving}
                  error={fieldErrors.accentColor?.[0]}
                  onChange={(next) => {
                    setAccentColor(next);
                    clearError("accentColor");
                  }}
                />
                <ColorPickerField
                  id="brand-background-color"
                  label={tr.settings.branding.backgroundColorLabel}
                  value={backgroundColor}
                  disabled={isSaving}
                  error={fieldErrors.backgroundColor?.[0]}
                  onChange={(next) => {
                    setBackgroundColor(next);
                    clearError("backgroundColor");
                  }}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-6">
            <Card className="border border-border ring-0 shadow-none">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Palette className="size-4" />
                  <span>{tr.settings.branding.previewTitle}</span>
                </CardTitle>
                <CardDescription>
                  Müşterilerinizin QR kodu okuttuğunda göreceği marka kartı.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div
                  className="relative overflow-hidden rounded-2xl border border-border transition-colors"
                  style={{
                    backgroundColor: previewBg,
                    color: previewForegroundColor,
                  }}
                >
                  {isFullscreenPreview && coverImage ? (
                    <>
                      <Image
                        src={coverImage.url}
                        alt={restaurant.name}
                        fill
                        sizes="400px"
                        className="object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{ backgroundColor: "rgba(12, 12, 14, 0.56)" }}
                      />
                    </>
                  ) : null}

                  {isTopCoverPreview && coverImage ? (
                    <div className="relative h-28 w-full overflow-hidden border-b border-border">
                      <Image
                        src={coverImage.url}
                        alt={restaurant.name}
                        fill
                        sizes="400px"
                        className="object-cover"
                      />
                    </div>
                  ) : null}

                  {!coverImage ? (
                    <div
                      className="h-2.5 w-full"
                      style={{ backgroundColor: previewPrimary }}
                    />
                  ) : null}

                  <div className="relative z-10 space-y-5 p-6 text-center">
                    <div
                      className={cn(
                        "mx-auto flex size-20 items-center justify-center overflow-hidden rounded-2xl border border-border bg-card",
                        isTopCoverPreview && "-mt-14",
                      )}
                    >
                      {logo ? (
                        <Image
                          src={logo.url}
                          alt={restaurant.name}
                          width={80}
                          height={80}
                          className="size-full object-contain p-1.5"
                        />
                      ) : (
                        <span
                          className="flex size-full items-center justify-center text-xl font-bold tracking-tight text-primary-foreground"
                          style={{ backgroundColor: previewPrimary }}
                        >
                          {getRestaurantInitials(restaurant.name)}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-center gap-2">
                        <h3
                          className="text-lg font-bold tracking-tight"
                          style={{ color: previewForegroundColor }}
                        >
                          {restaurant.name.trim() || "Restoran Adı"}
                        </h3>
                      </div>
                      <p
                        className="mx-auto max-w-xs text-xs leading-relaxed opacity-80"
                        style={{ color: previewForegroundColor }}
                      >
                        {restaurant.description.trim() ||
                          "Restoran sloganınız burada ziyaretçilere görünür."}
                      </p>
                    </div>

                    <div className="space-y-2 pt-1">
                      <div
                        className="w-full rounded-xl px-4 py-2.5 text-sm font-semibold"
                        style={{
                          backgroundColor: previewAccent,
                          color: previewAccentText,
                        }}
                      >
                        Menüleri İncele
                      </div>
                      <p
                        className="font-mono text-[11px] opacity-65"
                        style={{ color: previewForegroundColor }}
                      >
                        /qr/{restaurant.slug || "restoran-adresi"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>Yayın Durumu</span>
                  <Badge variant={restaurant.isActive ? "default" : "secondary"}>
                    {restaurant.isActive ? tr.common.active : tr.common.inactive}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{tr.common.saving}</span>
            </>
          ) : (
            <>
              <Save className="size-4" />
              <span>{tr.settings.branding.saveButton}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

function LocationTab({ restaurant, onSaved }: TabProps) {
  const router = useRouter();
  const [city, setCity] = useState(restaurant.location.city);
  const [district, setDistrict] = useState(restaurant.location.district);
  const [address, setAddress] = useState(restaurant.location.address);
  const [coordinates, setCoordinates] = useState<LocationCoordinates>({
    latitude: restaurant.location.latitude,
    longitude: restaurant.location.longitude,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function clearError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    setFieldErrors({});

    try {
      const result = await updateRestaurantSettingsAction(restaurant.id, {
        section: "location",
        data: {
          city,
          district,
          address,
          latitude: coordinates.latitude,
          longitude: coordinates.longitude,
        },
      });

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      onSaved(result.data);
      toast.success(tr.settings.saveSuccess);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Card className="border border-border ring-0 shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="size-4" />
            <span>{tr.settings.location.sectionTitle}</span>
          </CardTitle>
          <CardDescription>
            {tr.settings.location.mapHint}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="location-city">
                {tr.settings.location.cityLabel}
              </Label>
              <Input
                id="location-city"
                value={city}
                maxLength={80}
                disabled={isSaving}
                placeholder="Örn. İstanbul"
                aria-invalid={Boolean(fieldErrors.city?.length)}
                onChange={(event) => {
                  setCity(event.target.value);
                  clearError("city");
                }}
              />
              {fieldErrors.city?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.city[0]}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="location-district">
                {tr.settings.location.districtLabel}
              </Label>
              <Input
                id="location-district"
                value={district}
                maxLength={80}
                disabled={isSaving}
                placeholder="Örn. Kadıköy"
                aria-invalid={Boolean(fieldErrors.district?.length)}
                onChange={(event) => {
                  setDistrict(event.target.value);
                  clearError("district");
                }}
              />
              {fieldErrors.district?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.district[0]}
                </p>
              ) : null}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location-address">
              {tr.settings.location.addressLabel}
            </Label>
            <Textarea
              id="location-address"
              rows={2}
              maxLength={300}
              value={address}
              disabled={isSaving}
              placeholder="Mahalle, cadde, sokak ve kapı numarası"
              aria-invalid={Boolean(fieldErrors.address?.length)}
              onChange={(event) => {
                setAddress(event.target.value);
                clearError("address");
              }}
              className="resize-none"
            />
            {fieldErrors.address?.[0] ? (
              <p className="text-xs text-destructive">
                {fieldErrors.address[0]}
              </p>
            ) : null}
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>{tr.settings.location.mapLabel}</Label>
            <LocationMapPicker
              latitude={coordinates.latitude}
              longitude={coordinates.longitude}
              disabled={isSaving}
              onChange={(nextCoords) => {
                setCoordinates(nextCoords);
                clearError("latitude");
                clearError("longitude");
              }}
            />
            {fieldErrors.latitude?.[0] ? (
              <p className="text-xs text-destructive">
                {fieldErrors.latitude[0]}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{tr.common.saving}</span>
            </>
          ) : (
            <>
              <Save className="size-4" />
              <span>{tr.settings.location.saveButton}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

function WorkingHoursTab({ restaurant, onSaved }: TabProps) {
  const router = useRouter();
  const [hours, setHours] = useState<UpdateRestaurantWorkingHoursInput>(() =>
    mapDomainWorkingHoursToForm(restaurant),
  );
  const [isSaving, setIsSaving] = useState(false);

  function updateDay(
    day: DayOfWeek,
    patch: Partial<DailyWorkingHoursInput>,
  ) {
    setHours((prev) => ({
      ...prev,
      [day]: {
        ...prev[day],
        ...patch,
      },
    }));
  }

  function handleApplyMondayToWeekdays() {
    const monday = hours.monday;
    setHours((prev) => ({
      ...prev,
      tuesday: { ...monday },
      wednesday: { ...monday },
      thursday: { ...monday },
      friday: { ...monday },
    }));
    toast.success("Pazartesi saatleri Salı–Cuma günlerine uygulandı.");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    setIsSaving(true);
    try {
      const result = await updateRestaurantSettingsAction(restaurant.id, {
        section: "workingHours",
        data: hours,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      onSaved(result.data);
      toast.success(tr.settings.saveSuccess);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Card className="border border-border ring-0 shadow-none">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="size-4" />
              <span>{tr.settings.workingHours.sectionTitle}</span>
            </CardTitle>
            <CardDescription>
              {tr.settings.workingHours.sectionDescription}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSaving}
            onClick={handleApplyMondayToWeekdays}
          >
            <CopyCheck className="size-3.5" />
            <span>{tr.settings.workingHours.applyMondayToWeekdays}</span>
          </Button>
        </CardHeader>

        <CardContent className="space-y-3">
          {DAYS_OF_WEEK.map((day) => {
            const entry = hours[day];
            return (
              <div
                key={day}
                className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center justify-between gap-4 sm:min-w-50">
                  <span className="text-sm font-medium text-foreground">
                    {tr.days[day]}
                  </span>
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={`closed-${day}`}
                      className="text-xs font-normal text-muted-foreground"
                    >
                      {tr.settings.workingHours.closedLabel}
                    </Label>
                    <Switch
                      id={`closed-${day}`}
                      checked={entry.isClosed}
                      disabled={isSaving}
                      onCheckedChange={(checked) =>
                        updateDay(day, { isClosed: checked })
                      }
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={`open-${day}`}
                      className="text-xs text-muted-foreground"
                    >
                      {tr.settings.workingHours.openTimeLabel}
                    </Label>
                    <Input
                      id={`open-${day}`}
                      type="time"
                      value={entry.openTime}
                      disabled={isSaving || entry.isClosed}
                      onChange={(event) =>
                        updateDay(day, { openTime: event.target.value })
                      }
                      className="w-31 font-mono text-sm tabular-nums"
                    />
                  </div>

                  <span className="text-muted-foreground">—</span>

                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={`close-${day}`}
                      className="text-xs text-muted-foreground"
                    >
                      {tr.settings.workingHours.closeTimeLabel}
                    </Label>
                    <Input
                      id={`close-${day}`}
                      type="time"
                      value={entry.closeTime}
                      disabled={isSaving || entry.isClosed}
                      onChange={(event) =>
                        updateDay(day, { closeTime: event.target.value })
                      }
                      className="w-31 font-mono text-sm tabular-nums"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{tr.common.saving}</span>
            </>
          ) : (
            <>
              <Save className="size-4" />
              <span>{tr.settings.workingHours.saveButton}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

const SOCIAL_FIELDS = [
  {
    key: "instagram",
    label: "Instagram",
    placeholder: "https://instagram.com/restoraniniz veya @restoraniniz",
  },
  {
    key: "facebook",
    label: "Facebook",
    placeholder: "https://facebook.com/restoraniniz",
  },
  {
    key: "twitter",
    label: "X (Twitter)",
    placeholder: "https://x.com/restoraniniz",
  },
  {
    key: "tiktok",
    label: "TikTok",
    placeholder: "https://tiktok.com/@restoraniniz",
  },
  {
    key: "youtube",
    label: "YouTube",
    placeholder: "https://youtube.com/@restoraniniz",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    placeholder: "+90 555 123 45 67 veya https://wa.me/905551234567",
  },
  {
    key: "website",
    label: "Web Sitesi",
    placeholder: "https://www.restoraniniz.com",
  },
] as const;

type SocialFieldKey = (typeof SOCIAL_FIELDS)[number]["key"];

function ContactsTab({ restaurant, onSaved }: TabProps) {
  const router = useRouter();
  const [phones, setPhones] = useState<string[]>(() =>
    restaurant.contacts.phones.length > 0 ? [...restaurant.contacts.phones] : [],
  );
  const [email, setEmail] = useState(restaurant.contacts.email ?? "");
  const [socialLinks, setSocialLinks] = useState<Record<SocialFieldKey, string>>({
    instagram: restaurant.contacts.socialLinks.instagram ?? "",
    facebook: restaurant.contacts.socialLinks.facebook ?? "",
    twitter: restaurant.contacts.socialLinks.twitter ?? "",
    tiktok: restaurant.contacts.socialLinks.tiktok ?? "",
    youtube: restaurant.contacts.socialLinks.youtube ?? "",
    whatsapp: restaurant.contacts.socialLinks.whatsapp ?? "",
    website: restaurant.contacts.socialLinks.website ?? "",
  });
  const [wifiVisible, setWifiVisible] = useState(
    restaurant.guestFeatures?.wifi?.isVisible ?? false,
  );
  const [wifiSsid, setWifiSsid] = useState(
    restaurant.guestFeatures?.wifi?.ssid ?? "",
  );
  const [wifiPassword, setWifiPassword] = useState(
    restaurant.guestFeatures?.wifi?.password ?? "",
  );
  const [showWifiPassword, setShowWifiPassword] = useState(false);
  const [googleReviewUrl, setGoogleReviewUrl] = useState(
    restaurant.guestFeatures?.googleReviewUrl ?? "",
  );
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  function clearError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleAddPhone() {
    if (phones.length >= 5) {
      toast.error("En fazla 5 telefon numarası ekleyebilirsiniz.");
      return;
    }
    setPhones((prev) => [...prev, ""]);
  }

  function handlePhoneChange(index: number, value: string) {
    setPhones((prev) => prev.map((item, idx) => (idx === index ? value : item)));
    clearError("phones");
  }

  function handleRemovePhone(index: number) {
    setPhones((prev) => prev.filter((_, idx) => idx !== index));
    clearError("phones");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;

    const cleanedPhones = phones
      .map((item) => item.trim())
      .filter((item) => item.length > 0);

    setIsSaving(true);
    setFieldErrors({});

    try {
      const result = await updateRestaurantSettingsAction(restaurant.id, {
        section: "contacts",
        data: {
          phones: cleanedPhones,
          email: email.trim(),
          socialLinks,
          guestFeatures: {
            wifi: {
              isVisible: wifiVisible,
              ssid: wifiSsid.trim(),
              password: wifiPassword,
            },
            googleReviewUrl: googleReviewUrl.trim(),
          },
        },
      });

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        toast.error(result.error);
        return;
      }

      setPhones([...result.data.contacts.phones]);
      setWifiVisible(result.data.guestFeatures?.wifi?.isVisible ?? false);
      setWifiSsid(result.data.guestFeatures?.wifi?.ssid ?? "");
      setWifiPassword(result.data.guestFeatures?.wifi?.password ?? "");
      setGoogleReviewUrl(result.data.guestFeatures?.googleReviewUrl ?? "");
      onSaved(result.data);
      toast.success(tr.settings.saveSuccess);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border border-border ring-0 shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Phone className="size-4" />
              <span>Telefon & E-posta</span>
            </CardTitle>
            <CardDescription>
              Müşterilerinizin size ulaşabileceği telefon numaraları ve e-posta
              adresi.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>{tr.settings.contacts.phonesLabel}</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSaving || phones.length >= 5}
                  onClick={handleAddPhone}
                >
                  <Plus className="size-3.5" />
                  <span>{tr.settings.contacts.addPhone}</span>
                </Button>
              </div>

              {phones.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-muted/20 px-4 py-4 text-center text-xs text-muted-foreground">
                  Henüz telefon numarası eklenmedi. Eklemek için &ldquo;Telefon
                  Ekle&rdquo; butonuna tıklayın.
                </div>
              ) : (
                <div className="space-y-2">
                  {phones.map((phoneValue, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        type="tel"
                        value={phoneValue}
                        disabled={isSaving}
                        placeholder="+90 212 555 00 00"
                        onChange={(event) =>
                          handlePhoneChange(index, event.target.value)
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isSaving}
                        aria-label="Telefon numarasını sil"
                        onClick={() => handleRemovePhone(index)}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {fieldErrors.phones?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.phones[0]}
                </p>
              ) : null}
            </div>

            <Separator />

            <div className="space-y-2">
              <Label htmlFor="contacts-email" className="flex items-center gap-1.5">
                <Mail className="size-3.5 text-muted-foreground" />
                <span>{tr.settings.contacts.emailLabel}</span>
              </Label>
              <Input
                id="contacts-email"
                type="email"
                value={email}
                maxLength={120}
                disabled={isSaving}
                placeholder="info@restoraniniz.com"
                aria-invalid={Boolean(fieldErrors.email?.length)}
                onChange={(event) => {
                  setEmail(event.target.value);
                  clearError("email");
                }}
              />
              {fieldErrors.email?.[0] ? (
                <p className="text-xs text-destructive">
                  {fieldErrors.email[0]}
                </p>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card className="border border-border ring-0 shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Share2 className="size-4" />
              <span>{tr.settings.contacts.socialSectionTitle}</span>
            </CardTitle>
            <CardDescription>
              QR menü karşılama sayfasında gösterilecek sosyal medya ve web
              bağlantıları.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {SOCIAL_FIELDS.map((field) => (
              <div key={field.key} className="space-y-1.5">
                <Label htmlFor={`social-${field.key}`}>{field.label}</Label>
                <Input
                  id={`social-${field.key}`}
                  type={field.key === "website" ? "url" : "text"}
                  value={socialLinks[field.key]}
                  maxLength={200}
                  disabled={isSaving}
                  placeholder={field.placeholder}
                  onChange={(event) => {
                    const nextVal = event.target.value;
                    setSocialLinks((prev) => ({
                      ...prev,
                      [field.key]: nextVal,
                    }));
                    clearError("socialLinks");
                  }}
                />
              </div>
            ))}
            {fieldErrors.socialLinks?.[0] ? (
              <p className="text-xs text-destructive">
                {fieldErrors.socialLinks[0]}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Separator />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-1 lg:col-span-1">
          <h3 className="text-base font-semibold tracking-tight text-foreground">
            {tr.settings.guestFeatures.sectionTitle}
          </h3>
          <p className="text-sm text-muted-foreground">
            {tr.settings.guestFeatures.sectionDescription}
          </p>
        </div>

        <Card className="border border-border ring-0 shadow-none lg:col-span-2">
          <CardContent className="space-y-6 pt-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-3.5 py-2.5">
                <div className="flex items-start gap-2.5">
                  <Wifi className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <div className="space-y-0.5">
                    <Label
                      htmlFor="guest-wifi-visible"
                      className="text-sm font-medium"
                    >
                      {tr.settings.guestFeatures.wifiVisibleLabel}
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      {tr.settings.guestFeatures.wifiVisibleHint}
                    </p>
                  </div>
                </div>
                <Switch
                  id="guest-wifi-visible"
                  checked={wifiVisible}
                  disabled={isSaving}
                  onCheckedChange={(checked) => {
                    setWifiVisible(checked);
                    clearError("guestFeatures");
                  }}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="guest-wifi-ssid">
                    {tr.settings.guestFeatures.wifiSsidLabel}
                  </Label>
                  <Input
                    id="guest-wifi-ssid"
                    value={wifiSsid}
                    maxLength={64}
                    disabled={isSaving}
                    placeholder={tr.settings.guestFeatures.wifiSsidPlaceholder}
                    aria-invalid={Boolean(fieldErrors.guestFeatures?.length)}
                    onChange={(event) => {
                      setWifiSsid(event.target.value);
                      clearError("guestFeatures");
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="guest-wifi-password">
                    {tr.settings.guestFeatures.wifiPasswordLabel}
                  </Label>
                  <div className="relative">
                    <Input
                      id="guest-wifi-password"
                      type={showWifiPassword ? "text" : "password"}
                      value={wifiPassword}
                      maxLength={64}
                      disabled={isSaving}
                      placeholder={
                        tr.settings.guestFeatures.wifiPasswordPlaceholder
                      }
                      aria-invalid={Boolean(fieldErrors.guestFeatures?.length)}
                      onChange={(event) => {
                        setWifiPassword(event.target.value);
                        clearError("guestFeatures");
                      }}
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={isSaving}
                      aria-label={
                        showWifiPassword
                          ? tr.settings.guestFeatures.hidePassword
                          : tr.settings.guestFeatures.showPassword
                      }
                      onClick={() => setShowWifiPassword((prev) => !prev)}
                      className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                    >
                      {showWifiPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {tr.settings.guestFeatures.wifiPasswordHint}
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label
                htmlFor="guest-google-review-url"
                className="flex items-center gap-1.5"
              >
                <Star className="size-3.5 text-muted-foreground" />
                <span>{tr.settings.guestFeatures.googleReviewLabel}</span>
              </Label>
              <Input
                id="guest-google-review-url"
                type="url"
                value={googleReviewUrl}
                maxLength={500}
                disabled={isSaving}
                placeholder={tr.settings.guestFeatures.googleReviewPlaceholder}
                aria-invalid={Boolean(fieldErrors.guestFeatures?.length)}
                onChange={(event) => {
                  setGoogleReviewUrl(event.target.value);
                  clearError("guestFeatures");
                }}
              />
              <p className="text-xs text-muted-foreground">
                {tr.settings.guestFeatures.googleReviewHint}
              </p>
            </div>

            {fieldErrors.guestFeatures?.[0] ? (
              <p className="text-xs text-destructive">
                {fieldErrors.guestFeatures[0]}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              <span>{tr.common.saving}</span>
            </>
          ) : (
            <>
              <Save className="size-4" />
              <span>{tr.settings.contacts.saveButton}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

interface RestaurantSettingsTabsProps {
  restaurant: Restaurant;
}

export function RestaurantSettingsTabs({
  restaurant: initialRestaurant,
}: RestaurantSettingsTabsProps) {
  const [restaurant, setRestaurant] = useState<Restaurant>(initialRestaurant);
  const [activeTab, setActiveTab] = useState("general");

  return (
    <div className="space-y-6">
      <PageHeader
        title={tr.settings.title}
        description={tr.settings.description}
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (typeof value === "string") {
            setActiveTab(value);
          }
        }}
        className="space-y-6"
      >
        <div className="max-w-full overflow-x-auto pb-1">
          <TabsList className="h-auto w-max min-w-full justify-start gap-1 p-1 sm:w-fit sm:min-w-0">
            <TabsTrigger value="general" className="h-(--control-height) gap-2 px-3.5">
              <Store className="size-4" />
              <span>{tr.settings.tabs.general}</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="h-(--control-height) gap-2 px-3.5">
              <Palette className="size-4" />
              <span>{tr.settings.tabs.appearance}</span>
            </TabsTrigger>
            <TabsTrigger value="location" className="h-(--control-height) gap-2 px-3.5">
              <MapPin className="size-4" />
              <span>{tr.settings.tabs.location}</span>
            </TabsTrigger>
            <TabsTrigger value="workingHours" className="h-(--control-height) gap-2 px-3.5">
              <Clock className="size-4" />
              <span>{tr.settings.tabs.workingHours}</span>
            </TabsTrigger>
            <TabsTrigger value="contacts" className="h-(--control-height) gap-2 px-3.5">
              <Share2 className="size-4" />
              <span>{tr.settings.tabs.contacts}</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="general">
          <GeneralTab restaurant={restaurant} onSaved={setRestaurant} />
        </TabsContent>

        <TabsContent value="appearance">
          <AppearanceTab restaurant={restaurant} onSaved={setRestaurant} />
        </TabsContent>

        <TabsContent value="location">
          <LocationTab restaurant={restaurant} onSaved={setRestaurant} />
        </TabsContent>

        <TabsContent value="workingHours">
          <WorkingHoursTab restaurant={restaurant} onSaved={setRestaurant} />
        </TabsContent>

        <TabsContent value="contacts">
          <ContactsTab restaurant={restaurant} onSaved={setRestaurant} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
