"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, LayoutDashboard, RotateCcw } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

export default function DashboardRestaurantError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("[DashboardError]", error);
  }, [error]);

  const digest = getErrorDigest(error);

  return (
    <div className="flex min-h-[60vh] items-center justify-center py-8">
      <Card className="w-full max-w-md border border-destructive/30 ring-0 shadow-none">
        <CardHeader className="items-center text-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" />
          </div>
          <CardTitle className="text-xl">
            {tr.systemPages.dashboardErrorTitle}
          </CardTitle>
          <CardDescription className="leading-relaxed">
            {tr.systemPages.dashboardErrorDescription}
          </CardDescription>
        </CardHeader>

        {digest ? (
          <CardContent className="flex justify-center pt-0">
            <span className="rounded-md border bg-muted/40 px-3 py-1 font-mono text-xs text-muted-foreground">
              {tr.systemPages.errorDigestLabel}: {digest}
            </span>
          </CardContent>
        ) : null}

        <CardFooter className="flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button
            type="button"
            onClick={() => retry()}
            className="w-full gap-2 sm:w-auto"
          >
            <RotateCcw className="size-4" />
            <span>{tr.common.retry}</span>
          </Button>
          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full gap-2 sm:w-auto",
            )}
          >
            <LayoutDashboard className="size-4" />
            <span>{tr.systemPages.backToDashboard}</span>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
