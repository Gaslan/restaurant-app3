"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type {
  CurrencyCode,
  ProductOptionGroup,
  ProductOptionItem,
} from "@/core/domain";
import { getCurrencySymbol } from "@/lib/formatters/currency";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

interface ProductOptionGroupsEditorProps {
  optionGroups: ProductOptionGroup[];
  currency: CurrencyCode;
  onChange: (groups: ProductOptionGroup[]) => void;
  disabled?: boolean;
  error?: string;
}

function createEmptyOptionItem(): ProductOptionItem {
  return {
    id: crypto.randomUUID(),
    name: "",
    priceDelta: 0,
    isAvailable: true,
  };
}

export function ProductOptionGroupsEditor({
  optionGroups,
  currency,
  onChange,
  disabled = false,
  error,
}: ProductOptionGroupsEditorProps) {
  const currencySymbol = getCurrencySymbol(currency);

  function handleAddGroup() {
    if (disabled) return;
    const newGroup: ProductOptionGroup = {
      id: crypto.randomUUID(),
      name: "",
      selectionType: "single",
      isRequired: false,
      maxSelections: null,
      options: [createEmptyOptionItem()],
    };
    onChange([...optionGroups, newGroup]);
  }

  function handleRemoveGroup(groupId: string) {
    onChange(optionGroups.filter((group) => group.id !== groupId));
  }

  function updateGroup(
    groupId: string,
    updater: (group: ProductOptionGroup) => ProductOptionGroup,
  ) {
    onChange(
      optionGroups.map((group) =>
        group.id === groupId ? updater(group) : group,
      ),
    );
  }

  function handleAddOptionItem(groupId: string) {
    updateGroup(groupId, (group) => {
      if (group.options.length >= 30) return group;
      return {
        ...group,
        options: [...group.options, createEmptyOptionItem()],
      };
    });
  }

  function handleRemoveOptionItem(groupId: string, optionId: string) {
    updateGroup(groupId, (group) => {
      if (group.options.length <= 1) return group;
      return {
        ...group,
        options: group.options.filter((item) => item.id !== optionId),
      };
    });
  }

  function updateOptionItem(
    groupId: string,
    optionId: string,
    updater: (item: ProductOptionItem) => ProductOptionItem,
  ) {
    updateGroup(groupId, (group) => ({
      ...group,
      options: group.options.map((item) =>
        item.id === optionId ? updater(item) : item,
      ),
    }));
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-foreground">
            {tr.product.optionGroups}
          </p>
          <p className="text-xs text-muted-foreground">
            {tr.product.optionGroupsDescription}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || optionGroups.length >= 15}
          onClick={handleAddGroup}
          className="shrink-0 gap-1.5"
        >
          <Plus className="size-3.5" />
          <span>{tr.product.addOptionGroup}</span>
        </Button>
      </div>

      {optionGroups.length > 0 ? (
        <div className="space-y-4">
          {optionGroups.map((group, groupIndex) => (
            <div
              key={group.id}
              className="space-y-4 rounded-xl border bg-muted/20 p-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1 space-y-1.5">
                  <Label htmlFor={`option-group-name-${group.id}`}>
                    {tr.product.optionGroupName} #{groupIndex + 1}
                  </Label>
                  <Input
                    id={`option-group-name-${group.id}`}
                    value={group.name}
                    onChange={(event) =>
                      updateGroup(group.id, (prev) => ({
                        ...prev,
                        name: event.target.value,
                      }))
                    }
                    placeholder={tr.product.optionGroupNamePlaceholder}
                    maxLength={80}
                    disabled={disabled}
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => handleRemoveGroup(group.id)}
                  className="self-end text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                  <span>Grubu Sil</span>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-4 rounded-lg border bg-background/80 p-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {tr.product.selectionTypeLabel}
                  </p>
                  <div className="inline-flex rounded-lg border bg-muted/40 p-0.5">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        updateGroup(group.id, (prev) => ({
                          ...prev,
                          selectionType: "single",
                          maxSelections: null,
                        }))
                      }
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        group.selectionType === "single"
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tr.product.selectionSingle}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() =>
                        updateGroup(group.id, (prev) => ({
                          ...prev,
                          selectionType: "multiple",
                        }))
                      }
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                        group.selectionType === "multiple"
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {tr.product.selectionMultiple}
                    </button>
                  </div>
                </div>

                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                  <Switch
                    size="sm"
                    checked={group.isRequired}
                    disabled={disabled}
                    onCheckedChange={(checked: boolean) =>
                      updateGroup(group.id, (prev) => ({
                        ...prev,
                        isRequired: checked,
                      }))
                    }
                  />
                  <span>{tr.product.requiredLabel}</span>
                </label>

                {group.selectionType === "multiple" ? (
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={`group-max-${group.id}`}
                      className="text-xs text-muted-foreground"
                    >
                      {tr.product.maxSelectionsLabel}
                    </Label>
                    <Input
                      id={`group-max-${group.id}`}
                      type="number"
                      min="1"
                      step="1"
                      value={group.maxSelections ?? ""}
                      placeholder={tr.product.maxSelectionsPlaceholder}
                      disabled={disabled}
                      onChange={(event) => {
                        const raw = event.target.value;
                        if (raw === "") {
                          updateGroup(group.id, (prev) => ({
                            ...prev,
                            maxSelections: null,
                          }));
                          return;
                        }
                        const parsed = Number.parseInt(raw, 10);
                        updateGroup(group.id, (prev) => ({
                          ...prev,
                          maxSelections:
                            Number.isFinite(parsed) && parsed >= 1
                              ? parsed
                              : null,
                        }));
                      }}
                      className="h-7 w-24 text-xs tabular-nums"
                    />
                  </div>
                ) : null}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground">
                    {tr.product.optionsListLabel} ({group.options.length})
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    disabled={disabled || group.options.length >= 30}
                    onClick={() => handleAddOptionItem(group.id)}
                    className="gap-1"
                  >
                    <Plus className="size-3" />
                    <span>{tr.product.addOptionItem}</span>
                  </Button>
                </div>

                <div className="space-y-2">
                  {group.options.map((option) => (
                    <div
                      key={option.id}
                      className="grid grid-cols-1 gap-2.5 rounded-lg border bg-background p-2.5 sm:grid-cols-[1fr_140px_auto_auto] sm:items-center"
                    >
                      <Input
                        value={option.name}
                        aria-label={tr.product.optionItemName}
                        placeholder={tr.product.optionItemNamePlaceholder}
                        maxLength={60}
                        disabled={disabled}
                        onChange={(event) =>
                          updateOptionItem(group.id, option.id, (prev) => ({
                            ...prev,
                            name: event.target.value,
                          }))
                        }
                      />

                      <div className="relative">
                        <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                          +{currencySymbol}
                        </span>
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          aria-label={tr.product.optionItemPriceDelta}
                          value={option.priceDelta}
                          disabled={disabled}
                          onFocus={(event) => event.currentTarget.select()}
                          onChange={(event) => {
                            const raw = event.target.value;
                            const parsed = raw === "" ? 0 : Number(raw);
                            const safePriceDelta =
                              Number.isFinite(parsed) && parsed >= 0
                                ? parsed
                                : 0;
                            updateOptionItem(group.id, option.id, (prev) => ({
                              ...prev,
                              priceDelta: safePriceDelta,
                            }));
                          }}
                          className="pl-9 tabular-nums"
                        />
                      </div>

                      <label className="flex cursor-pointer items-center gap-2 px-1 text-xs font-medium text-muted-foreground">
                        <Switch
                          size="sm"
                          checked={option.isAvailable}
                          disabled={disabled}
                          aria-label={`${option.name || "Seçenek"} müsaitlik durumu`}
                          onCheckedChange={(checked: boolean) =>
                            updateOptionItem(group.id, option.id, (prev) => ({
                              ...prev,
                              isAvailable: checked,
                            }))
                          }
                        />
                        <span>
                          {option.isAvailable
                            ? tr.product.available
                            : tr.product.soldOut}
                        </span>
                      </label>

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        disabled={disabled || group.options.length <= 1}
                        aria-label={
                          group.options.length <= 1
                            ? "Her grupta en az bir seçenek olmalıdır"
                            : `${option.name || "Seçeneği"} kaldır`
                        }
                        onClick={() =>
                          handleRemoveOptionItem(group.id, option.id)
                        }
                        className="justify-self-end text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed bg-muted/20 px-4 py-5 text-center text-xs text-muted-foreground">
          {tr.product.optionGroupsEmpty}
        </div>
      )}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
