"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Globe,
  Loader2,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  checkSlugAvailabilityAction,
  createInitialRestaurantAction,
  createRestaurantAction,
} from "@/actions/restaurant.actions";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import {
  CURRENCY_CATALOG,
  isCurrencyCode,
  type CurrencyCode,
} from "@/core/domain";
import { tr } from "@/lib/i18n/tr";
import { slugify } from "@/lib/slug";

type SlugStatus =
  | { state: "idle"; slug?: string }
  | { state: "checking"; slug: string }
  | { state: "available"; slug: string }
  | { state: "unavailable"; slug: string; reason: string };

interface OnboardingFormProps {
  mode?: "onboarding" | "additional";
  cancelHref?: string;
}

export function OnboardingForm({
  mode = "onboarding",
  cancelHref,
}: OnboardingFormProps) {
  const isAdditional = mode === "additional";
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [currency, setCurrency] = useState<CurrencyCode>("TRY");
  const [slogan, setSlogan] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [slugResult, setSlugResult] = useState<SlugStatus | null>(null);

  const checkRequestIdRef = useRef(0);
  const trimmedSlug = slug.trim().toLowerCase();

  useEffect(() => {
    if (trimmedSlug.length < 3) {
      checkRequestIdRef.current += 1;
      return;
    }

    const requestId = ++checkRequestIdRef.current;

    const timer = setTimeout(async () => {
      try {
        const result = await checkSlugAvailabilityAction(trimmedSlug);
        if (checkRequestIdRef.current !== requestId) {
          return;
        }

        if (!result.success) {
          setSlugResult({ state: "idle", slug: trimmedSlug });
          return;
        }

        if (result.data.available) {
          setSlugResult({
            state: "available",
            slug: trimmedSlug,
          });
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

    return () => {
      clearTimeout(timer);
    };
  }, [trimmedSlug]);

  const slugStatus: SlugStatus =
    trimmedSlug.length < 3
      ? { state: "idle" }
      : slugResult && slugResult.slug === trimmedSlug
        ? slugResult
        : { state: "checking", slug: trimmedSlug };

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    setFormError(null);
    clearFieldError("name");

    if (!isSlugManuallyEdited) {
      setSlug(slugify(nextName));
      clearFieldError("slug");
    }
  }

  function handleSlugChange(nextSlug: string) {
    setIsSlugManuallyEdited(true);
    setSlug(nextSlug.toLowerCase());
    setFormError(null);
    clearFieldError("slug");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const action = isAdditional
        ? createRestaurantAction
        : createInitialRestaurantAction;
      const result = await action({
        name,
        slug,
        currency,
        slogan: slogan.trim() ? slogan.trim() : undefined,
      });

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.error);
        toast.error(result.error);
        setIsSubmitting(false);
        return;
      }

      toast.success(
        isAdditional
          ? tr.newRestaurant.successMessage
          : tr.onboarding.successMessage,
      );
      router.push(`/dashboard/${result.data.id}`);
      router.refresh();
    } catch {
      toast.error(tr.errors.unexpected);
      setFormError(tr.errors.unexpected);
      setIsSubmitting(false);
    }
  }

  const selectedCurrency = CURRENCY_CATALOG.find(
    (item) => item.code === currency,
  );
  const previewSlug = slug.trim() || "restoran-adiniz";

  return (
    <Card className="w-full max-w-xl border border-border ring-0 shadow-none">
      <CardHeader className="space-y-1.5 border-b pb-5">
        <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" />
          <span>
            {isAdditional ? tr.newRestaurant.badge : "Hızlı Başlangıç"}
          </span>
        </div>
        <CardTitle className="text-xl font-semibold tracking-tight">
          {isAdditional ? tr.newRestaurant.title : tr.onboarding.title}
        </CardTitle>
        <CardDescription className="text-sm leading-relaxed">
          {isAdditional
            ? tr.newRestaurant.description
            : tr.onboarding.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="restaurant-name">
              {tr.onboarding.restaurantNameLabel}
            </Label>
            <Input
              id="restaurant-name"
              name="name"
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(event) => handleNameChange(event.target.value)}
              placeholder={tr.onboarding.restaurantNamePlaceholder}
              aria-invalid={Boolean(fieldErrors.name?.length)}
              disabled={isSubmitting}
              className="h-10"
            />
            {fieldErrors.name?.[0] ? (
              <p className="text-xs text-destructive">{fieldErrors.name[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="restaurant-slug">{tr.onboarding.slugLabel}</Label>
            <Input
              id="restaurant-slug"
              name="slug"
              type="text"
              required
              minLength={3}
              maxLength={60}
              value={slug}
              onChange={(event) => handleSlugChange(event.target.value)}
              placeholder={tr.onboarding.slugPlaceholder}
              aria-invalid={
                Boolean(fieldErrors.slug?.length) ||
                slugStatus.state === "unavailable"
              }
              disabled={isSubmitting}
              className="h-10 font-mono text-sm"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <Globe className="size-3.5 shrink-0" />
                <span>{tr.onboarding.slugPreviewLabel}:</span>
                <code className="font-mono font-medium break-all text-foreground">
                  /qr/{previewSlug}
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
              <p className="text-xs text-destructive">{fieldErrors.slug[0]}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="restaurant-currency">
              {tr.onboarding.currencyLabel}
            </Label>
            <Select
              value={currency}
              onValueChange={(value) => {
                if (typeof value === "string" && isCurrencyCode(value)) {
                  setCurrency(value);
                  clearFieldError("currency");
                }
              }}
              disabled={isSubmitting}
            >
              <SelectTrigger id="restaurant-currency" className="h-10 w-full">
                <SelectValue>
                  {selectedCurrency?.label ?? tr.onboarding.currencyLabel}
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
            <p className="text-xs text-muted-foreground">
              {tr.onboarding.currencyHint}
            </p>
            {fieldErrors.currency?.[0] ? (
              <p className="text-xs text-destructive">
                {fieldErrors.currency[0]}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="restaurant-slogan">
                {tr.onboarding.sloganLabel}
              </Label>
              <span className="text-xs text-muted-foreground tabular-nums">
                {slogan.length}/160
              </span>
            </div>
            <Textarea
              id="restaurant-slogan"
              name="slogan"
              rows={2}
              maxLength={160}
              value={slogan}
              onChange={(event) => {
                setSlogan(event.target.value);
                clearFieldError("slogan");
              }}
              placeholder={tr.onboarding.sloganPlaceholder}
              aria-invalid={Boolean(fieldErrors.slogan?.length)}
              disabled={isSubmitting}
              className="resize-none"
            />
            {fieldErrors.slogan?.[0] ? (
              <p className="text-xs text-destructive">
                {fieldErrors.slogan[0]}
              </p>
            ) : null}
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
            {cancelHref ? (
              <Link
                href={cancelHref}
                className={buttonVariants({
                  variant: "outline",
                  size: "lg",
                  className: "h-11 sm:w-auto",
                })}
              >
                {tr.common.cancel}
              </Link>
            ) : null}
            <Button
              type="submit"
              size="lg"
              disabled={isSubmitting || slugStatus.state === "checking"}
              className="h-11 w-full flex-1 text-sm font-medium"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>{tr.onboarding.submittingButton}</span>
                </>
              ) : (
                <span>
                  {isAdditional
                    ? tr.newRestaurant.submitButton
                    : tr.onboarding.submitButton}
                </span>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
