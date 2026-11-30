"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { tr } from "@/lib/i18n/tr";

interface CopyQrLinkButtonProps {
  slug: string;
}

export function CopyQrLinkButton({ slug }: CopyQrLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const relativePath = `/qr/${slug}`;
    const targetUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${relativePath}`
        : relativePath;

    try {
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      toast.success(tr.dashboard.copiedLink);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Bağlantı kopyalanamadı.");
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
      {copied ? (
        <Check className="size-4 text-emerald-600" />
      ) : (
        <Copy className="size-4" />
      )}
      <span>{copied ? "Kopyalandı" : tr.dashboard.copyLink}</span>
    </Button>
  );
}
