"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Pipette } from "lucide-react";
import { HexColorPicker } from "react-colorful";
import { useMediaQuery } from "@/components/qr/use-media-query";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

const DEFAULT_SWATCHES = [
  "#18181b",
  "#291c14",
  "#14332a",
  "#1e293b",
  "#d97706",
  "#b45309",
  "#e11d48",
  "#65a30d",
  "#ffffff",
  "#faf7f2",
] as const;

interface EyeDropperConstructor {
  new (): {
    open: () => Promise<{ sRGBHex: string }>;
  };
}

function getSwatchCheckColor(hex: string): string {
  if (!HEX_COLOR_PATTERN.test(hex)) {
    return "#18181b";
  }
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#18181b" : "#ffffff";
}

function subscribeNoop(): () => void {
  return () => {};
}

export interface ColorPickerFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  swatches?: readonly string[];
  error?: string;
  disabled?: boolean;
}

export function ColorPickerField({
  id,
  label,
  value,
  onChange,
  swatches = DEFAULT_SWATCHES,
  error,
  disabled = false,
}: ColorPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [draftColor, setDraftColor] = useState(value);
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const hasEyeDropper = useSyncExternalStore(
    subscribeNoop,
    () => typeof window !== "undefined" && "EyeDropper" in window,
    () => false,
  );

  const safeCommittedValue = HEX_COLOR_PATTERN.test(value)
    ? value.toLowerCase()
    : "#18181b";
  const isDraftValid = HEX_COLOR_PATTERN.test(draftColor);
  const safeDraftValue = isDraftValid
    ? draftColor.toLowerCase()
    : safeCommittedValue;

  function handleOpenChange(nextOpen: boolean) {
    if (disabled && nextOpen) return;
    setDraftColor(value);
    setOpen(nextOpen);
  }

  function handleCancel() {
    handleOpenChange(false);
  }

  function handleConfirm() {
    if (!isDraftValid) return;
    onChange(draftColor.toLowerCase());
    setOpen(false);
  }

  async function handleEyeDropper() {
    if (disabled || !hasEyeDropper) return;
    const EyeDropperCtor = (
      window as unknown as { EyeDropper?: EyeDropperConstructor }
    ).EyeDropper;
    if (!EyeDropperCtor) return;

    try {
      const eyeDropper = new EyeDropperCtor();
      const result = await eyeDropper.open();
      if (result?.sRGBHex && HEX_COLOR_PATTERN.test(result.sRGBHex)) {
        setDraftColor(result.sRGBHex.toLowerCase());
      }
    } catch {
      // Kullanıcı seçimi iptal ettiğinde sessizce yoksay
    }
  }

  const triggerClassName =
    "inline-flex h-(--control-height) w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-input bg-background p-1.5 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";

  const panel = (
    <div className="space-y-3.5">
      <div className="brand-color-picker" data-vaul-no-drag="">
        <HexColorPicker
          color={safeDraftValue}
          onChange={(next) => setDraftColor(next.toLowerCase())}
        />
      </div>

      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="size-9 shrink-0 rounded-lg border border-border"
          style={{ backgroundColor: safeDraftValue }}
        />
        <Input
          type="text"
          value={draftColor}
          maxLength={7}
          placeholder="#18181b"
          aria-label={`${label} hex kodu`}
          onChange={(event) => setDraftColor(event.target.value.toLowerCase())}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              handleConfirm();
            }
          }}
          className="font-mono text-sm"
        />
        {hasEyeDropper && isDesktop ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleEyeDropper}
            aria-label="Ekrandan renk seç"
            className="shrink-0"
          >
            <Pipette className="size-4" />
          </Button>
        ) : null}
      </div>

      {swatches.length > 0 ? (
        <div className="grid grid-cols-5 gap-2">
          {swatches.map((swatch) => {
            const normalizedSwatch = swatch.toLowerCase();
            const isSelected = safeDraftValue === normalizedSwatch;

            return (
              <button
                key={normalizedSwatch}
                type="button"
                aria-label={`Renk seç: ${normalizedSwatch}`}
                aria-pressed={isSelected}
                onClick={() => setDraftColor(normalizedSwatch)}
                className={cn(
                  "flex h-7 w-full cursor-pointer items-center justify-center rounded-md border transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isSelected
                    ? "border-foreground ring-1 ring-foreground"
                    : "border-border",
                )}
                style={{ backgroundColor: normalizedSwatch }}
              >
                {isSelected ? (
                  <Check
                    className="size-3.5"
                    style={{ color: getSwatchCheckColor(normalizedSwatch) }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        {isDesktop ? (
          <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger
              disabled={disabled}
              aria-label={`${label} renk seçiciyi aç`}
              className={triggerClassName}
            >
              <span
                className="size-full rounded-sm border border-border/80"
                style={{ backgroundColor: safeCommittedValue }}
              />
            </PopoverTrigger>
            <PopoverContent align="start" sideOffset={8}>
              {panel}
              <div className="mt-4 flex items-center justify-end gap-2 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                >
                  {tr.common.cancel}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={!isDraftValid}
                  onClick={handleConfirm}
                >
                  {tr.common.ok}
                </Button>
              </div>
            </PopoverContent>
          </Popover>
        ) : (
          <>
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleOpenChange(true)}
              aria-label={`${label} renk seçiciyi aç`}
              className={triggerClassName}
            >
              <span
                className="size-full rounded-sm border border-border/80"
                style={{ backgroundColor: safeCommittedValue }}
              />
            </button>

            <Drawer open={open} onOpenChange={handleOpenChange}>
              <DrawerContent className="max-h-[85vh]">
                <DrawerHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <DrawerTitle className="text-base">{label}</DrawerTitle>
                    <span className="font-mono text-xs text-muted-foreground">
                      {safeDraftValue}
                    </span>
                  </div>
                  <DrawerDescription className="sr-only">
                    Renk paletinden seçim yapın veya hex kodu girin.
                  </DrawerDescription>
                </DrawerHeader>
                <div className="overflow-y-auto px-4 pb-2">{panel}</div>
                <DrawerFooter className="grid grid-cols-2 gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                  >
                    {tr.common.cancel}
                  </Button>
                  <Button
                    type="button"
                    disabled={!isDraftValid}
                    onClick={handleConfirm}
                  >
                    {tr.common.ok}
                  </Button>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          </>
        )}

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
