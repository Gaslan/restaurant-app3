import { Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImagePlaceholderProps {
  className?: string;
  iconClassName?: string;
}

/**
 * Görseli olmayan ürün/kategori kayıtları için sade, markaya uyumlu yer tutucu.
 * Düz yüzey (gradyansız) + ince çizgili ikon; renkler restoranın
 * `--brand-*` CSS değişkenlerinden gelir, böylece açık/koyu temalara uyum sağlar.
 */
export function ImagePlaceholder({
  className,
  iconClassName,
}: ImagePlaceholderProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute inset-0 flex items-center justify-center",
        className,
      )}
      style={{ backgroundColor: "var(--brand-surface-subtle)" }}
    >
      <Utensils
        strokeWidth={1.25}
        className={cn("size-7 opacity-50", iconClassName)}
        style={{ color: "var(--brand-muted-fg)" }}
      />
    </div>
  );
}
