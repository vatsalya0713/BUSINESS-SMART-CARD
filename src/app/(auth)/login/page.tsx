"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuCircleCheck as CheckCircle2, LuLoaderCircle as Loader2 } from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CheckboxField, PasswordField, TextField } from "@/components/forms/fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { GoogleAuthButton, Phase1AuthNotice } from "@/features/auth/auth-ui";
import { emailSchema } from "@/lib/validation";
import { services } from "@/services";

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
  remember: z.boolean().optional(),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  async function onSubmit(values: LoginValues) {
    setServerError(null);
    const res = await services.auth.login(values);
    if (!res.ok) {
      setServerError(res.error ?? "Unable to sign in");
      return;
    }
    setSuccess(true);
    router.push(res.data?.redirectTo ?? "/dashboard");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h2">Welcome back</h1>
        <p className="type-body-sm mt-1 text-muted-foreground">Sign in to manage your digital business cards.</p>
      </div>

      <GoogleAuthButton label="Sign in with Google" />

      <div className="relative flex items-center py-1">
        <span className="w-full border-t" />
        <span className="bg-card px-2.5 text-xs text-muted-foreground">or</span>
        <span className="w-full border-t" />
      </div>

      {serverError && (
        <Alert variant="destructive">
          <AlertDescription>{serverError}</AlertDescription>
        </Alert>
      )}

      {success ? (
        <div className="rounded-xl border border-success/30 bg-success/10 p-4 text-center text-sm">
          <CheckCircle2 className="mx-auto size-6 text-success" />
          <p className="mt-2 font-medium">Validated! Opening demo dashboard…</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <TextField control={control} name="email" type="email" label="Work Email" placeholder="aditi@northstargrowth.in" autoComplete="email" required />
          <PasswordField
            control={control}
            name="password"
            required
            autoComplete="current-password"
            labelAction={
              <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                Forgot password?
              </Link>
            }
          />
          <CheckboxField control={control} name="remember" label="Keep me signed in on this device" />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {isSubmitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      )}

      <Phase1AuthNotice />

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create your free card
        </Link>
      </p>
    </div>
  );
}
