import type { ComponentProps } from "react";

import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

type AuthFieldProps = Omit<ComponentProps<typeof Input>, "id" | "name"> & {
  name: "name" | "email" | "password";
  label: string;
  error?: string;
  hint?: string;
};

// Labelled input with its message directly below, linked for screen readers.
export function AuthField({
  name,
  label,
  error,
  hint,
  ...props
}: AuthFieldProps) {
  const id = `auth-${name}`;
  // The error replaces the hint, which states the same rule.
  const messageId = error || hint ? `${id}-message` : undefined;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={messageId}
        className="h-11 aria-invalid:border-destructive"
        {...props}
      />
      {error ? (
        <p id={messageId} className="text-sm text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
