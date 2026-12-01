"use client";

import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/infrastructure/auth/auth-client";
import { tr } from "@/lib/i18n/tr";

function GoogleIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-4 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.03 21.17 7.19 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.03a7.17 7.17 0 0 1 0-4.06V6.83H1.02a12.01 12.01 0 0 0 0 10.34l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.19 0 3.03 2.83 1.02 6.83l4.01 3.14c.98-2.95 3.73-5.22 6.97-5.22Z"
      />
    </svg>
  );
}

export function LoginCard() {
  const [isLoading, setIsLoading] = useState(false);

  async function handleGoogleLogin() {
    if (isLoading) return;
    setIsLoading(true);

    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
      });

      if (result?.error) {
        toast.error(result.error.message || tr.auth.loginError);
        setIsLoading(false);
      }
    } catch {
      toast.error(tr.auth.loginError);
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-md border border-border ring-0 shadow-none">
      <CardHeader className="space-y-2 pb-2 text-center">
        <CardTitle className="text-xl font-semibold tracking-tight">
          {tr.auth.loginTitle}
        </CardTitle>
        <CardDescription className="text-sm leading-relaxed">
          {tr.auth.loginDescription}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-4">
        <Button
          type="button"
          size="lg"
          variant="outline"
          onClick={handleGoogleLogin}
          disabled={isLoading}
          className="h-11 w-full gap-2.5 text-sm font-medium"
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <GoogleIcon />
          )}
          <span>
            {isLoading ? tr.auth.signingIn : tr.auth.continueWithGoogle}
          </span>
        </Button>

        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-emerald-600" />
          <span>Google OAuth ile güvenli oturum açma</span>
        </div>
      </CardContent>
    </Card>
  );
}
