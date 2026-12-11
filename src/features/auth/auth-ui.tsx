"use client";

import { LuCheck as Check, LuInfo as Info } from "react-icons/lu";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { IS_MOCK_DATA, services } from "@/services";
import { passwordStrength } from "@/lib/validation";
import { cn } from "@/lib/utils";

export function GoogleAuthButton({ label = "Continue with Google" }: { label?: string }) {
  async function handleGoogleAuth() {
    if (IS_MOCK_DATA) {
      toast.info("Google sign-in UI preview", {
        description: "OAuth provider executes automatically when NEXT_PUBLIC_SERVICE_PROVIDER=supabase.",
      });
      return;
    }
    const res = await services.auth.signInWithGoogle();
    if (!res.ok || !res.data?.redirectTo) {
      toast.error(res.error ?? "Google sign-in unavailable.");
      return;
    }
    window.location.href = res.data.redirectTo;
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="h-10 w-full"
      onClick={handleGoogleAuth}
    >
      <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        />
        <path
          fill="#34A853"
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        />
        <path
          fill="#FBBC05"
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
        />
        <path
          fill="#EA4335"
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        />
      </svg>
      {label}
    </Button>
  );
}

const STRENGTH_LABELS = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const;
const STRENGTH_COLORS = ["bg-muted", "bg-destructive", "bg-warning", "bg-info", "bg-success"] as const;

export function PasswordStrengthMeter({ password }: { password: string }) {
  const score = passwordStrength(password);
  const rules = [
    { label: "8+ characters", ok: password.length >= 8 },
    { label: "Uppercase & lowercase", ok: /[A-Z]/.test(password) && /[a-z]/.test(password) },
    { label: "At least one number", ok: /[0-9]/.test(password) },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={cn("h-1.5 flex-1 rounded-full transition-colors", score >= step ? STRENGTH_COLORS[score] : "bg-muted")}
          />
        ))}
        <span className="ml-2 text-[11px] font-medium text-muted-foreground">{STRENGTH_LABELS[score]}</span>
      </div>
      <ul className="grid grid-cols-3 gap-1 text-[11px]">
        {rules.map((r) => (
          <li key={r.label} className={cn("flex items-center gap-1", r.ok ? "text-success" : "text-muted-foreground")}>
            <Check className="size-3 shrink-0" />
            <span className="truncate">{r.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Phase1AuthNotice() {
  if (!IS_MOCK_DATA) return null;
  return (
    <Alert className="bg-subtle">
      <Info className="size-4 text-primary" />
      <AlertDescription className="text-xs text-muted-foreground">
        Demo auth mode active (NEXT_PUBLIC_SERVICE_PROVIDER=mock). Switch to &quot;supabase&quot; for live sessions.
      </AlertDescription>
    </Alert>
  );
}
