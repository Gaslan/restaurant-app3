"use client";

import { useSyncExternalStore } from "react";
import {
  Clock,
  ExternalLink,
  Globe,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  X,
} from "lucide-react";
import type { PublicRestaurantDto } from "@/application/services/public-qr.service";
import { GoogleReviewCard } from "@/components/qr/google-review-card";
import { PublicLocationMap } from "@/components/qr/public-location-map";
import { useMediaQuery } from "@/components/qr/use-media-query";
import { WifiCopyCard } from "@/components/qr/wifi-copy-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  DAYS_OF_WEEK,
  type DayOfWeek,
  type LocaleCode,
  type RestaurantSocialLinks,
  type WeeklyWorkingHours,
} from "@/core/domain";
import { getQrDictionary } from "@/lib/i18n/qr-locales";
import { cn } from "@/lib/utils";

const JS_DAY_TO_DAY_OF_WEEK: readonly DayOfWeek[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

function parseTimeToMinutes(time: string): number | null {
  const parts = time.split(":");
  if (parts.length !== 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

export function getLiveOpenStatus(
  workingHours: WeeklyWorkingHours,
  now: Date,
): { isOpenNow: boolean; currentDay: DayOfWeek } {
  const dayIndex = now.getDay();
  const currentDay = JS_DAY_TO_DAY_OF_WEEK[dayIndex] ?? "monday";
  const prevDay = JS_DAY_TO_DAY_OF_WEEK[(dayIndex + 6) % 7] ?? "sunday";
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const todayHours = workingHours[currentDay];
  if (todayHours?.isOpen) {
    const openMins = parseTimeToMinutes(todayHours.openTime);
    const closeMins = parseTimeToMinutes(todayHours.closeTime);
    if (openMins !== null && closeMins !== null) {
      if (closeMins > openMins) {
        if (currentMinutes >= openMins && currentMinutes < closeMins) {
          return { isOpenNow: true, currentDay };
        }
      } else if (closeMins < openMins) {
        if (currentMinutes >= openMins) {
          return { isOpenNow: true, currentDay };
        }
      } else {
        return { isOpenNow: true, currentDay };
      }
    }
  }

  const prevHours = workingHours[prevDay];
  if (prevHours?.isOpen) {
    const prevOpenMins = parseTimeToMinutes(prevHours.openTime);
    const prevCloseMins = parseTimeToMinutes(prevHours.closeTime);
    if (
      prevOpenMins !== null &&
      prevCloseMins !== null &&
      prevCloseMins < prevOpenMins &&
      currentMinutes < prevCloseMins
    ) {
      return { isOpenNow: true, currentDay };
    }
  }

  return { isOpenNow: false, currentDay };
}

function subscribeMinuteTick(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  const timer = window.setInterval(onStoreChange, 60_000);
  return () => window.clearInterval(timer);
}

function getClientMinuteTick(): number {
  return Math.floor(Date.now() / 60_000);
}

function useClientMinuteTick(): number | null {
  return useSyncExternalStore(
    subscribeMinuteTick,
    getClientMinuteTick,
    () => null,
  );
}

type SocialPlatform = keyof RestaurantSocialLinks;

function isSafeHttpUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeSocialUrl(
  platform: SocialPlatform,
  rawValue: string | undefined,
): string | null {
  if (!rawValue) return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const lowered = trimmed.toLowerCase();
  if (
    lowered.startsWith("javascript:") ||
    lowered.startsWith("data:") ||
    lowered.startsWith("vbscript:")
  ) {
    return null;
  }

  if (lowered.startsWith("http://") || lowered.startsWith("https://")) {
    return isSafeHttpUrl(trimmed) ? trimmed : null;
  }

  const handle = trimmed.replace(/^@/, "");
  if (!handle) return null;

  switch (platform) {
    case "instagram":
      return `https://instagram.com/${encodeURIComponent(handle)}`;
    case "facebook":
      return `https://facebook.com/${encodeURIComponent(handle)}`;
    case "twitter":
      return `https://x.com/${encodeURIComponent(handle)}`;
    case "tiktok":
      return `https://tiktok.com/@${encodeURIComponent(handle)}`;
    case "youtube":
      return `https://youtube.com/@${encodeURIComponent(handle)}`;
    case "whatsapp": {
      const digits = trimmed.replace(/[^\d]/g, "");
      return digits.length >= 7 ? `https://wa.me/${digits}` : null;
    }
    case "website":
      return isSafeHttpUrl(`https://${trimmed}`)
        ? `https://${trimmed}`
        : null;
    default:
      return null;
  }
}

export function LiveOpenStatusBadge({
  workingHours,
  locale = "tr",
  className,
}: {
  workingHours: WeeklyWorkingHours;
  locale?: LocaleCode;
  className?: string;
}) {
  const minuteTick = useClientMinuteTick();
  const dict = getQrDictionary(locale);

  if (minuteTick === null) {
    return null;
  }

  const { isOpenNow } = getLiveOpenStatus(
    workingHours,
    new Date(minuteTick * 60_000),
  );

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
        isOpenNow
          ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
          : "border-destructive/30 bg-destructive/10 text-destructive",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-2 rounded-full",
          isOpenNow ? "bg-emerald-500" : "bg-destructive",
        )}
      />
      <span>{isOpenNow ? dict.openNow : dict.closedNow}</span>
    </span>
  );
}

export function RestaurantInfoContent({
  restaurant,
  locale,
}: {
  restaurant: PublicRestaurantDto;
  locale?: LocaleCode;
}) {
  const activeLocale = locale ?? restaurant.activeLocale;
  const dict = getQrDictionary(activeLocale);
  const minuteTick = useClientMinuteTick();
  const liveStatus =
    minuteTick !== null
      ? getLiveOpenStatus(
          restaurant.workingHours,
          new Date(minuteTick * 60_000),
        )
      : null;

  const socialItems: ReadonlyArray<{
    key: SocialPlatform;
    label: string;
  }> = [
    { key: "instagram", label: "Instagram" },
    { key: "whatsapp", label: "WhatsApp" },
    { key: "website", label: dict.websiteLabel },
    { key: "facebook", label: "Facebook" },
    { key: "twitter", label: "X (Twitter)" },
    { key: "tiktok", label: "TikTok" },
    { key: "youtube", label: "YouTube" },
  ];

  const { phones, email, socialLinks } = restaurant.contacts;
  const activeSocialLinks = socialItems
    .map((item) => ({
      ...item,
      href: normalizeSocialUrl(item.key, socialLinks[item.key]),
    }))
    .filter(
      (item): item is { key: SocialPlatform; label: string; href: string } =>
        item.href !== null,
    );

  const hasContacts = phones.length > 0 || Boolean(email);
  const { address, district, city, latitude, longitude } = restaurant.location;
  const districtCity = [district, city].filter(Boolean).join(" / ");
  const hasAddressText = Boolean(address || districtCity);
  const hasCoordinates = latitude !== null && longitude !== null;
  const hasGuestFeatures = Boolean(
    restaurant.wifi || restaurant.googleReviewUrl,
  );

  return (
    <div className="space-y-6">
      {hasGuestFeatures ? (
        <section className="space-y-3">
          <WifiCopyCard wifi={restaurant.wifi} locale={activeLocale} />
          <GoogleReviewCard
            googleReviewUrl={restaurant.googleReviewUrl}
            locale={activeLocale}
          />
        </section>
      ) : null}

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock
              className="size-4 shrink-0"
              style={{ color: "var(--brand-accent, #d97706)" }}
            />
            <h3 className="text-sm font-semibold tracking-tight">
              {dict.workingHoursTitle}
            </h3>
          </div>
          <LiveOpenStatusBadge
            workingHours={restaurant.workingHours}
            locale={activeLocale}
          />
        </div>

        <div
          className="divide-y rounded-xl border"
          style={{
            borderColor: "var(--brand-border, rgba(24,24,27,0.1))",
            backgroundColor: "var(--brand-surface, rgba(255,255,255,0.94))",
          }}
        >
          {DAYS_OF_WEEK.map((day) => {
            const schedule = restaurant.workingHours[day];
            const isToday = liveStatus?.currentDay === day;

            return (
              <div
                key={day}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                style={{
                  borderColor: "var(--brand-border, rgba(24,24,27,0.1))",
                  backgroundColor: isToday
                    ? "var(--brand-surface-subtle, rgba(24,24,27,0.035))"
                    : undefined,
                }}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "font-medium",
                      isToday ? "font-semibold" : "opacity-85",
                    )}
                  >
                    {dict.days[day]}
                  </span>
                  {isToday ? (
                    <span
                      className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: "var(--brand-accent, #d97706)",
                        color: "var(--brand-on-accent, #ffffff)",
                      }}
                    >
                      {dict.todayBadge}
                    </span>
                  ) : null}
                </div>

                <span
                  dir={schedule?.isOpen ? "ltr" : undefined}
                  className={cn(
                    "font-mono text-xs tabular-nums sm:text-sm",
                    schedule?.isOpen ? "font-medium" : "opacity-60",
                  )}
                >
                  {schedule?.isOpen
                    ? `${schedule.openTime} – ${schedule.closeTime}`
                    : dict.closedDay}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {hasContacts ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Phone
              className="size-4 shrink-0"
              style={{ color: "var(--brand-accent, #d97706)" }}
            />
            <h3 className="text-sm font-semibold tracking-tight">
              {dict.contactTitle}
            </h3>
          </div>

          <div className="flex flex-col gap-2">
            {phones.map((phone) => (
              <a
                key={phone}
                href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                className="flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-opacity hover:opacity-80"
                style={{
                  borderColor: "var(--brand-border, rgba(24,24,27,0.1))",
                  backgroundColor:
                    "var(--brand-surface, rgba(255,255,255,0.94))",
                }}
              >
                <Phone className="size-4 shrink-0 opacity-70" />
                <span dir="ltr" className="tabular-nums">
                  {phone}
                </span>
              </a>
            ))}

            {email ? (
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-opacity hover:opacity-80"
                style={{
                  borderColor: "var(--brand-border, rgba(24,24,27,0.1))",
                  backgroundColor:
                    "var(--brand-surface, rgba(255,255,255,0.94))",
                }}
              >
                <Mail className="size-4 shrink-0 opacity-70" />
                <span dir="ltr" className="truncate">
                  {email}
                </span>
              </a>
            ) : null}
          </div>
        </section>
      ) : null}

      {activeSocialLinks.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Share2
              className="size-4 shrink-0"
              style={{ color: "var(--brand-accent, #d97706)" }}
            />
            <h3 className="text-sm font-semibold tracking-tight">
              {dict.socialTitle}
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeSocialLinks.map((item) => (
              <a
                key={item.key}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-80"
                style={{
                  borderColor: "var(--brand-border, rgba(24,24,27,0.1))",
                  backgroundColor:
                    "var(--brand-surface, rgba(255,255,255,0.94))",
                }}
              >
                {item.key === "whatsapp" ? (
                  <MessageCircle className="size-3.5 shrink-0" />
                ) : item.key === "website" ? (
                  <Globe className="size-3.5 shrink-0" />
                ) : (
                  <ExternalLink className="size-3.5 shrink-0" />
                )}
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {hasAddressText || hasCoordinates ? (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <MapPin
              className="size-4 shrink-0"
              style={{ color: "var(--brand-accent, #d97706)" }}
            />
            <h3 className="text-sm font-semibold tracking-tight">
              {dict.locationTitle}
            </h3>
          </div>

          {hasAddressText ? (
            <div
              className="rounded-xl border px-3.5 py-3 text-sm leading-relaxed"
              style={{
                borderColor: "var(--brand-border, rgba(24,24,27,0.1))",
                backgroundColor:
                  "var(--brand-surface, rgba(255,255,255,0.94))",
              }}
            >
              {address ? <p className="font-medium">{address}</p> : null}
              {districtCity ? (
                <p
                  className="text-xs"
                  style={{ color: "var(--brand-muted-fg, #52525b)" }}
                >
                  {districtCity}
                </p>
              ) : null}
            </div>
          ) : null}

          {hasCoordinates ? (
            <PublicLocationMap
              latitude={latitude}
              longitude={longitude}
              restaurantName={restaurant.name}
              primaryColor={restaurant.branding.primaryColor}
              accentColor={restaurant.branding.accentColor}
              locale={activeLocale}
            />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

interface RestaurantInfoSheetProps {
  restaurant: PublicRestaurantDto;
  locale?: LocaleCode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RestaurantInfoSheet({
  restaurant,
  locale,
  open,
  onOpenChange,
}: RestaurantInfoSheetProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const activeLocale = locale ?? restaurant.activeLocale;
  const dict = getQrDictionary(activeLocale);

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          dir={restaurant.dir}
          className="max-h-[85vh] overflow-y-auto p-6 sm:max-w-lg"
        >
          <DialogHeader className="text-start">
            <DialogTitle>{restaurant.name}</DialogTitle>
            <DialogDescription>
              {restaurant.description || dict.infoSectionTitle}
            </DialogDescription>
          </DialogHeader>
          <div className="pt-2">
            <RestaurantInfoContent
              restaurant={restaurant}
              locale={activeLocale}
            />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent
        dir={restaurant.dir}
        className="flex max-h-[85vh] flex-col"
      >
        <DrawerHeader className="flex flex-row items-start justify-between gap-2 border-b pb-3 text-start">
          <div className="space-y-1">
            <DrawerTitle>{restaurant.name}</DrawerTitle>
            <DrawerDescription>
              {restaurant.description || dict.infoSectionTitle}
            </DrawerDescription>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => onOpenChange(false)}
            aria-label={dict.closeLabel}
          >
            <X className="size-4" />
          </Button>
        </DrawerHeader>
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 pb-8">
          <RestaurantInfoContent
            restaurant={restaurant}
            locale={activeLocale}
          />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
