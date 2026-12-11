"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuCircleCheck as CheckCircle2, LuLoaderCircle as Loader2 } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";

import { PasswordField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { PasswordStrengthMeter, Phase1AuthNotice } from "@/features/auth/auth-ui";
import { passwordSchema } from "@/lib/validation";
import { services } from "@/services";

const schema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export default function ResetPasswordPage() {
  const [done, setDone] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const pw = useWatch({ control, name: "password" }) ?? "";

  async function onSubmit(values: z.infer<typeof schema>) {
    await services.auth.resetPassword(values.password);
    setDone(true);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h2">Set a new password</h1>
        <p className="type-body-sm mt-1 text-muted-foreground">Choose a strong password you don&apos;t use elsewhere.</p>
      </div>

      {done ? (
        <div className="space-y-4 rounded-xl border border-success/30 bg-success/10 p-5 text-center">
          <CheckCircle2 className="mx-auto size-8 text-success" />
          <p className="text-sm font-semibold">Password updated (Demo)</p>
          <Button asChild className="w-full">
            <Link href="/login">Continue to Sign in</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <PasswordField control={control} name="password" label="New Password" autoComplete="new-password" required />
            <PasswordStrengthMeter password={pw} />
          </div>
          <PasswordField control={control} name="confirmPassword" label="Confirm New Password" autoComplete="new-password" required />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            Update password
          </Button>
        </form>
      )}

      <Phase1AuthNotice />
    </div>
  );
}
