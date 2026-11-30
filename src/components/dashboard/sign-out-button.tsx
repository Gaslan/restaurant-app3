"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/infrastructure/auth/auth-client";
import { tr } from "@/lib/i18n/tr";

interface SignOutButtonProps {
  variant?: "ghost" | "outline" | "secondary";
  size?: "sm" | "default";
  className?: string;
}

export function SignOutButton({
  variant = "outline",
  size = "sm",
  className,
}: SignOutButtonProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleSignOut() {
    if (isPending) return;
    setIsPending(true);

    try {
      const result = await authClient.signOut();
      if (result?.error) {
        toast.error(tr.auth.signOutError);
        setIsPending(false);
        return;
      }

      toast.success(tr.auth.signOutSuccess);
      router.push("/login");
      router.refresh();
    } catch {
      toast.error(tr.auth.signOutError);
      setIsPending(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleSignOut}
      disabled={isPending}
      className={className}
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <LogOut className="size-4" />
      )}
      <span>{isPending ? tr.auth.signingOut : tr.auth.signOut}</span>
    </Button>
  );
}
