import { ExternalLink, Star } from "lucide-react";
import { tr } from "@/lib/i18n/tr";

interface GoogleReviewCardProps {
  googleReviewUrl?: string;
}

export function GoogleReviewCard({ googleReviewUrl }: GoogleReviewCardProps) {
  if (!googleReviewUrl) {
    return null;
  }

  let isSafeHttps = false;
  try {
    const parsed = new URL(googleReviewUrl);
    isSafeHttps = parsed.protocol === "https:";
  } catch {
    isSafeHttps = false;
  }

  if (!isSafeHttps) {
    return null;
  }

  return (
    <a
      href={googleReviewUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:outline-none"
      style={{
        borderColor: "var(--brand-border, var(--border))",
        backgroundColor: "var(--brand-surface, var(--card))",
      }}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div
          className="flex size-9 shrink-0 items-center justify-center rounded-lg border"
          style={{
            borderColor: "var(--brand-border, var(--border))",
            backgroundColor: "var(--brand-surface-subtle, var(--muted))",
            color: "var(--brand-accent, var(--foreground))",
          }}
        >
          <Star className="size-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight">
            {tr.qr.googleReviewTitle}
          </p>
          <p
            className="text-xs"
            style={{ color: "var(--brand-muted-fg, var(--muted-foreground))" }}
          >
            {tr.qr.googleReviewSubtitle}
          </p>
        </div>
      </div>

      <ExternalLink className="size-4 shrink-0 opacity-70" />
    </a>
  );
}
