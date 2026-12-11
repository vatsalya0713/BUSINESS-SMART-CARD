"use client";

import { LuEye as Eye, LuEyeOff as EyeOff } from "react-icons/lu";
import { useId, useState, type ReactNode } from "react";
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/**
 * React Hook Form field wrappers.
 * Each renders label + control + description + error with correct
 * aria-invalid / aria-describedby wiring. Use with zodResolver schemas.
 */

interface BaseFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label?: ReactNode;
  description?: ReactNode;
  className?: string;
  required?: boolean;
}

export function FieldShell({
  id,
  label,
  description,
  error,
  required,
  className,
  children,
  labelAction,
}: {
  id: string;
  label?: ReactNode;
  description?: ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
  labelAction?: ReactNode;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={id} className="type-label">
            {label}
            {required && (
              <span className="text-destructive" aria-hidden>
                {" "}
                *
              </span>
            )}
          </Label>
          {labelAction}
        </div>
      )}
      {children}
      {description && !error && (
        <p id={`${id}-desc`} className="type-caption text-muted-foreground">
          {description}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="type-caption font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  required,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  labelAction,
  prefix,
}: BaseFieldProps<T> & {
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  labelAction?: ReactNode;
  prefix?: ReactNode;
}) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell id={id} label={label} description={description} error={fieldState.error?.message} required={required} className={className} labelAction={labelAction}>
          <div className="relative">
            {prefix && (
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">{prefix}</span>
            )}
            <Input
              id={id}
              type={type}
              placeholder={placeholder}
              autoComplete={autoComplete}
              inputMode={inputMode}
              aria-invalid={!!fieldState.error}
              aria-describedby={fieldState.error ? `${id}-error` : description ? `${id}-desc` : undefined}
              aria-required={required}
              className={prefix ? "pl-[var(--prefix-pad,4.5rem)]" : undefined}
              {...field}
              value={(field.value as string | undefined) ?? ""}
            />
          </div>
        </FieldShell>
      )}
    />
  );
}

export function PasswordField<T extends FieldValues>({
  control,
  name,
  label = "Password",
  description,
  className,
  required,
  autoComplete = "current-password",
  labelAction,
}: BaseFieldProps<T> & { autoComplete?: string; labelAction?: ReactNode }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell id={id} label={label} description={description} error={fieldState.error?.message} required={required} className={className} labelAction={labelAction}>
          <div className="relative">
            <Input
              id={id}
              type={visible ? "text" : "password"}
              autoComplete={autoComplete}
              aria-invalid={!!fieldState.error}
              aria-describedby={fieldState.error ? `${id}-error` : description ? `${id}-desc` : undefined}
              className="pr-10"
              {...field}
              value={(field.value as string | undefined) ?? ""}
            />
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={visible ? "Hide password" : "Show password"}
              aria-pressed={visible}
            >
              {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </FieldShell>
      )}
    />
  );
}

export function TextareaField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  required,
  placeholder,
  rows = 4,
  maxLength,
}: BaseFieldProps<T> & { placeholder?: string; rows?: number; maxLength?: number }) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const len = ((field.value as string | undefined) ?? "").length;
        return (
          <FieldShell
            id={id}
            label={label}
            description={description}
            error={fieldState.error?.message}
            required={required}
            className={className}
            labelAction={maxLength ? <span className="type-caption text-muted-foreground tabular-nums">{len}/{maxLength}</span> : undefined}
          >
            <Textarea
              id={id}
              rows={rows}
              placeholder={placeholder}
              maxLength={maxLength}
              aria-invalid={!!fieldState.error}
              aria-describedby={fieldState.error ? `${id}-error` : description ? `${id}-desc` : undefined}
              {...field}
              value={(field.value as string | undefined) ?? ""}
            />
          </FieldShell>
        );
      }}
    />
  );
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  required,
  placeholder = "Select…",
  options,
}: BaseFieldProps<T> & { placeholder?: string; options: readonly { value: string; label: string }[] }) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell id={id} label={label} description={description} error={fieldState.error?.message} required={required} className={className}>
          <Select value={(field.value as string | undefined) ?? ""} onValueChange={field.onChange}>
            <SelectTrigger
              id={id}
              className="w-full"
              aria-invalid={!!fieldState.error}
              aria-describedby={fieldState.error ? `${id}-error` : undefined}
              onBlur={field.onBlur}
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldShell>
      )}
    />
  );
}

export function CheckboxField<T extends FieldValues>({
  control,
  name,
  label,
  className,
}: Omit<BaseFieldProps<T>, "description" | "required"> & { label: ReactNode }) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <div className={cn("space-y-1", className)}>
          <div className="flex items-start gap-2.5">
            <Checkbox
              id={id}
              checked={!!field.value}
              onCheckedChange={(v) => field.onChange(v === true)}
              aria-invalid={!!fieldState.error}
              aria-describedby={fieldState.error ? `${id}-error` : undefined}
              className="mt-0.5"
            />
            <Label htmlFor={id} className="type-body-sm leading-snug font-normal text-muted-foreground">
              {label}
            </Label>
          </div>
          {fieldState.error && (
            <p id={`${id}-error`} role="alert" className="type-caption pl-6.5 font-medium text-destructive">
              {fieldState.error.message}
            </p>
          )}
        </div>
      )}
    />
  );
}
