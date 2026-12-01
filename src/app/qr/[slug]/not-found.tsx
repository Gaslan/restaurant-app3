import Link from "next/link";
import { UtensilsCrossed } from "lucide-react";
import { tr } from "@/lib/i18n/tr";

export default function QrMenuNotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6 py-16 text-center text-foreground">
      <div className="flex max-w-md flex-col items-center space-y-4">
        <div className="flex size-14 items-center justify-center rounded-2xl border bg-muted/50">
          <UtensilsCrossed className="size-6 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          {tr.qr.notFoundTitle}
        </h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {tr.qr.notFoundDescription}
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex items-center justify-center rounded-full border px-5 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
        >
          {tr.systemPages.goHome}
        </Link>
      </div>
    </main>
  );
}
