"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LuCircleCheck as CheckCircle2, LuLoaderCircle as Loader2, LuMail as Mail } from "react-icons/lu";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/button";
import { Phase1AuthNotice } from "@/features/auth/auth-ui";
import { services } from "@/services";

const schema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit verification code (e.g. 123456)"),
});

export default function VerifyEmailPage() {
  const [verified, setVerified] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { code: "" },
  });

  async function onSubmit(values: z.infer<typeof schema>) {
    const res = await services.auth.verifyEmail(values.code);
    if (!res.ok) {
      toast.error(res.error ?? "Invalid verification code");
      return;
    }
    setVerified(true);
    toast.success("Email verified (Demo)");
  }

  return (
    <div className="space-y-6">
      <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Mail className="size-5" />
      </div>
      <div>
        <h1 className="type-h2">Verify your email</h1>
        <p className="type-body-sm mt-1 text-muted-foreground">
          Enter any 6-digit code (e.g. <span className="font-mono font-medium">123456</span>) to continue to onboarding.
        </p>
      </div>

      {verified ? (
        <div className="space-y-4 rounded-xl border border-success/30 bg-success/10 p-5 text-center">
          <CheckCircle2 className="mx-auto size-8 text-success" />
          <p className="text-sm font-semibold">Email verified</p>
          <Button asChild className="w-full">
            <Link href="/onboarding">Continue to Onboarding</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <TextField control={control} name="code" label="6-Digit Verification Code" placeholder="123456" inputMode="numeric" required />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            Verify email
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={async () => {
              const res = await services.auth.resendVerificationEmail();
              if (res.ok) toast.info("Verification instructions sent");
              else toast.error(res.error ?? "Unable to resend verification email");
            }}
          >
            Resend code
          </Button>
        </form>
      )}

      <Phase1AuthNotice />
    </div>
  );
}
