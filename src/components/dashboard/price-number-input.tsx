"use client";

import { useState, type KeyboardEvent, type MouseEvent } from "react";
import { Minus, Plus } from "lucide-react";
import { roundToTwoDecimals } from "@/core/domain";
import { formatPriceAmount } from "@/lib/formatters/currency";
import { cn } from "@/lib/utils";

export interface PriceNumberInputProps {
  value: number;
  currencySymbol: string;
  onChange: (nextValue: number) => void;
  disabled?: boolean;
  isModified?: boolean;
  step?: number;
  max?: number;
  size?: "default" | "sm";
  ariaLabel: string;
}

const DEFAULT_MAX_PRICE = 10_000_000;

function formatEditableNumber(value: number): string {
  const safe = roundToTwoDecimals(Math.max(0, value));
  if (Number.isInteger(safe)) {
    return String(safe);
  }
  return safe.toFixed(2).replace(".", ",");
}

function parseLocalizedDecimal(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s+/g, "");
  if (!trimmed) {
    return null;
  }

  // Hem `125,50` hem `125.50` girişlerini destekle.
  const normalized = trimmed.replace(",", ".");
  if (!/^\d*(?:\.\d*)?$/.test(normalized)) {
    return null;
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return null;
  }

  return parsed;
}

export function PriceNumberInput({
  value,
  currencySymbol,
  onChange,
  disabled = false,
  isModified = false,
  step = 1,
  max = DEFAULT_MAX_PRICE,
  size = "default",
  ariaLabel,
}: PriceNumberInputProps) {
  const [isFocused, setIsFocused] = useState(false);
  const [draft, setDraft] = useState("");

  function clampAndCommit(nextRaw: number) {
    const clamped = Math.min(max, Math.max(0, roundToTwoDecimals(nextRaw)));
    onChange(clamped);
    return clamped;
  }

  function applyStep(delta: number) {
    if (disabled) return;
    const base = isFocused ? (parseLocalizedDecimal(draft) ?? value) : value;
    const next = clampAndCommit(base + delta);
    if (isFocused) {
      setDraft(formatEditableNumber(next));
    }
  }

  function handleStepClick(
    event: MouseEvent<HTMLButtonElement>,
    direction: -1 | 1,
  ) {
    const multiplier = event.shiftKey ? 5 : 1;
    applyStep(direction * step * multiplier);
  }

  function handleFocus() {
    setDraft(formatEditableNumber(value));
    setIsFocused(true);
  }

  function handleBlur() {
    const parsed = parseLocalizedDecimal(draft);
    if (parsed !== null) {
      clampAndCommit(parsed);
    }
    setIsFocused(false);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      applyStep(step * (event.shiftKey ? 5 : 1));
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      applyStep(-step * (event.shiftKey ? 5 : 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setDraft(formatEditableNumber(value));
      setIsFocused(false);
      event.currentTarget.blur();
    }
  }

  const isSmall = size === "sm";
  const displayValue = isFocused ? draft : formatPriceAmount(value);

  return (
    <div
      className={cn(
        "inline-flex w-full items-stretch overflow-hidden rounded-md border bg-background shadow-none transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
        isModified ? "border-primary/60" : "border-input",
        disabled && "opacity-50",
        isSmall ? "h-7" : "h-8",
      )}
    >
      <button
        type="button"
        tabIndex={-1}
        disabled={disabled || value <= 0}
        onClick={(event) => handleStepClick(event, -1)}
        aria-label={`${ariaLabel} azalt`}
        className={cn(
          "flex shrink-0 items-center justify-center border-r border-border bg-muted/30 text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
          isSmall ? "w-6" : "w-7",
        )}
      >
        <Minus className="size-3" />
      </button>

      <div className="relative flex min-w-0 flex-1 items-center">
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none pl-1.5 text-muted-foreground select-none tabular-nums",
            isSmall ? "text-[11px]" : "text-xs",
          )}
        >
          {currencySymbol}
        </span>
        <input
          type="text"
          inputMode="decimal"
          aria-label={ariaLabel}
          disabled={disabled}
          value={displayValue}
          onFocus={(event) => {
            handleFocus();
            event.currentTarget.select();
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          onChange={(event) => {
            const raw = event.target.value;
            setDraft(raw);
            const parsed = parseLocalizedDecimal(raw);
            if (parsed !== null) {
              clampAndCommit(parsed);
            }
          }}
          className={cn(
            "h-full w-full min-w-0 bg-transparent pr-1.5 pl-1 text-right font-semibold text-foreground outline-none tabular-nums",
            isSmall ? "text-xs" : "text-sm",
          )}
        />
      </div>

      <button
        type="button"
        tabIndex={-1}
        disabled={disabled || value >= max}
        onClick={(event) => handleStepClick(event, 1)}
        aria-label={`${ariaLabel} artır`}
        className={cn(
          "flex shrink-0 items-center justify-center border-l border-border bg-muted/30 text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground disabled:pointer-events-none disabled:opacity-40",
          isSmall ? "w-6" : "w-7",
        )}
      >
        <Plus className="size-3" />
      </button>
    </div>
  );
}
