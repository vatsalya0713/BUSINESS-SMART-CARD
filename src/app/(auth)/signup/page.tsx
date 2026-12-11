"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuLoaderCircle as Loader2 } from "react-icons/lu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { CheckboxField, PasswordField, TextField } from "@/components/forms/fields";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { GoogleAuthButton, PasswordStrengthMeter, Phase1AuthNotice } from "@/features/auth/auth-ui";
import { emailSchema, passwordSchema } from "@/lib/validation";
import { services } from "@/services";

const signupSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name"),
  email: emailSchema,
  password: passwordSchema,
  acceptTerms: z.boolean().refine((v) => v, "Please accept the Terms and Privacy Policy"),
});

type SignupValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: "", email: "", password: "", acceptTerms: false },
  });

  const passwordValue = useWatch({ control, name: "password" }) ?? "";

  async function onSubmit(values: SignupValues) {
    setServerError(null);
    const res = await services.auth.signup(values);
    if (!res.ok) {
      setServerError(res.error ?? "Unable to create account");
      return;
    }
    toast.success("Account preview created", { description: "Proceeding to email verification." });
    router.push(res.data?.redirectTo ?? "/verify-email");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h2">Create your free card</h1>
        <p className="type-body-sm mt-1 text-muted-foreground">Start with a free account — upgrade only when you need team or pro tools.</p>
      </div>

      <GoogleAuthButton label="Sign up with Google" />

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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <TextField control={control} name="name" label="Full Name" placeholder="Aditi Sharma" autoComplete="name" required />
        <TextField control={control} name="email" type="email" label="Work Email" placeholder="aditi@northstargrowth.in" autoComplete="email" required />
        <div className="space-y-2">
          <PasswordField control={control} name="password" required autoComplete="new-password" />
          <PasswordStrengthMeter password={passwordValue} />
        </div>
        <CheckboxField
          control={control}
          name="acceptTerms"
          label={
            <>
              I agree to the{" "}
              <Link href="/terms" className="text-foreground underline">
                Terms of Service
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="text-foreground underline">
                Privacy Policy
              </Link>
              .
            </>
          }
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {isSubmitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <Phase1AuthNotice />

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
