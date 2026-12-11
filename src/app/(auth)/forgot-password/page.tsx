"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuArrowLeft as ArrowLeft, LuLoaderCircle as Loader2, LuMailCheck as MailCheck } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Phase1AuthNotice } from "@/features/auth/auth-ui";
import { emailSchema } from "@/lib/validation";
import { services } from "@/services";

const schema = z.object({ email: emailSchema });

export default function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    await services.auth.requestPasswordReset(values.email);
    setSentTo(values.email);
  }

  return (
    <div className="space-y-6">
      <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" /> Back to sign in
      </Link>

      <div>
        <h1 className="type-h2">Reset your password</h1>
        <p className="type-body-sm mt-1 text-muted-foreground">
          Enter the email associated with your account and we&apos;ll send a reset link.
        </p>
      </div>

      {sentTo ? (
        <div className="space-y-4 rounded-xl border bg-subtle p-5 text-center">
          <MailCheck className="mx-auto size-8 text-primary" />
          <p className="text-sm font-medium">Reset link preview sent to {sentTo}</p>
          <p className="text-xs text-muted-foreground">
            In Phase 1 no email is actually sent. You can preview the next screen directly below.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Button asChild>
              <Link href="/reset-password">Preview Reset Password Screen</Link>
            </Button>
            <Button variant="ghost" onClick={() => setSentTo(null)}>
              Use a different email
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <TextField control={control} name="email" type="email" label="Account Email" placeholder="you@company.in" required />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            Send reset link
          </Button>
        </form>
      )}

      <Phase1AuthNotice />
    </div>
  );
}
