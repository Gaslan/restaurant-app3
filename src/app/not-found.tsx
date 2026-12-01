import Link from "next/link";
import { ArrowLeft, Compass, LayoutDashboard } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { tr } from "@/lib/i18n/tr";
import { cn } from "@/lib/utils";

export default function RootNotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-muted/20 px-6 py-16 text-center text-foreground">
      <div className="flex max-w-md flex-col items-center space-y-5">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-border bg-background">
          <Compass className="size-7 text-muted-foreground" />
        </div>

        <Badge variant="outline" className="font-mono text-xs tabular-nums">
          {tr.systemPages.notFoundCode}
        </Badge>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {tr.systemPages.notFoundTitle}
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            {tr.systemPages.notFoundDescription}
          </p>
        </div>

        <div className="flex w-full flex-col gap-2.5 pt-2 sm:w-auto sm:flex-row">
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "default" }), "gap-2")}
          >
            <ArrowLeft className="size-4" />
            <span>{tr.systemPages.goHome}</span>
          </Link>
          <Link
            href="/dashboard"
            className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
          >
            <LayoutDashboard className="size-4" />
            <span>{tr.systemPages.goDashboard}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
