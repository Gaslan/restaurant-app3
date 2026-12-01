"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

function getErrorDigest(error: unknown): string | null {
  if (
    error instanceof Error &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string"
  ) {
    return (error as { digest: string }).digest;
  }
  return null;
}

export default function RootErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[AppError]", error);
  }, [error]);

  const digest = getErrorDigest(error);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-muted/20 px-6 py-16 text-center text-foreground">
      <div className="flex max-w-md flex-col items-center space-y-5">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10 text-destructive">
          <AlertTriangle className="size-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {tr.systemPages.errorTitle}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {tr.systemPages.errorDescription}
          </p>
        </div>

        {digest ? (
          <p className="rounded-md border bg-muted/40 px-3 py-1 font-mono text-xs text-muted-foreground">
            {tr.systemPages.errorDigestLabel}: {digest}
          </p>
        ) : null}

        <div className="flex w-full flex-col gap-2.5 pt-2 sm:w-auto sm:flex-row">
          <Button type="button" onClick={() => retry()} className="gap-2">
            <RotateCcw className="size-4" />
            <span>{tr.common.retry}</span>
          </Button>
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
          >
            <Home className="size-4" />
            <span>{tr.systemPages.goHome}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
