"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteRestaurantAction } from "@/actions/restaurant.actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tr } from "@/lib/i18n/tr";

interface DeleteRestaurantDangerZoneProps {
  restaurantId: string;
  restaurantName: string;
  restaurantSlug: string;
}

export function DeleteRestaurantDangerZone({
  restaurantId,
  restaurantName,
  restaurantSlug,
}: DeleteRestaurantDangerZoneProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirmationSlug, setConfirmationSlug] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isSlugMatched =
    confirmationSlug.trim().toLowerCase() === restaurantSlug.toLowerCase();

  function handleOpenChange(nextOpen: boolean) {
    if (isDeleting) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      setConfirmationSlug("");
      setErrorMessage(null);
    }
  }

  async function handleDelete() {
    if (isDeleting || !isSlugMatched) return;

    setIsDeleting(true);
    setErrorMessage(null);

    try {
      const result = await deleteRestaurantAction(
        restaurantId,
        confirmationSlug,
      );

      if (!result.success) {
        setErrorMessage(result.error);
        toast.error(result.error);
        setIsDeleting(false);
        return;
      }

      toast.success(tr.settings.dangerZone.deleteSuccess);
      setOpen(false);
      router.replace(
        result.data.nextRestaurantId
          ? `/dashboard/${result.data.nextRestaurantId}`
          : "/onboarding",
      );
      router.refresh();
    } catch {
      setErrorMessage(tr.errors.unexpected);
      toast.error(tr.errors.unexpected);
      setIsDeleting(false);
    }
  }

  return (
    <Card className="border border-destructive/40 bg-destructive/5 ring-0 shadow-none">
      <CardHeader className="space-y-1.5">
        <CardTitle className="flex items-center gap-2 text-base text-destructive">
          <AlertTriangle className="size-4 shrink-0" />
          <span>{tr.settings.dangerZone.title}</span>
        </CardTitle>
        <CardDescription className="text-sm leading-relaxed">
          {tr.settings.dangerZone.description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          type="button"
          variant="destructive"
          onClick={() => handleOpenChange(true)}
          className="w-full gap-2 sm:w-auto"
        >
          <Trash2 className="size-4" />
          <span>{tr.settings.dangerZone.deleteButton}</span>
        </Button>

        <AlertDialog open={open} onOpenChange={handleOpenChange}>
          <AlertDialogContent className="sm:max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle>
                {tr.settings.dangerZone.dialogTitle}
              </AlertDialogTitle>
              <AlertDialogDescription>
                <span className="font-semibold text-foreground">
                  {restaurantName}
                </span>{" "}
                {tr.settings.dangerZone.dialogDescription}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-2.5">
              <Label htmlFor="delete-restaurant-slug" className="text-xs">
                {tr.settings.dangerZone.slugPromptLabel}{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold break-all text-foreground">
                  {restaurantSlug}
                </code>
              </Label>
              <Input
                id="delete-restaurant-slug"
                type="text"
                value={confirmationSlug}
                onChange={(event) => {
                  setConfirmationSlug(event.target.value);
                  setErrorMessage(null);
                }}
                placeholder={restaurantSlug}
                disabled={isDeleting}
                autoComplete="off"
                className="font-mono text-sm"
              />
              {errorMessage ? (
                <p className="text-xs text-destructive">{errorMessage}</p>
              ) : null}
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>
                {tr.common.cancel}
              </AlertDialogCancel>
              <AlertDialogAction
                type="button"
                variant="destructive"
                disabled={!isSlugMatched || isDeleting}
                onClick={handleDelete}
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>{tr.common.deleting}</span>
                  </>
                ) : (
                  <span>{tr.settings.dangerZone.confirmButton}</span>
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
