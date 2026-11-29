"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { Button } from "@/shared/components/ui/button";
import { authClient } from "../auth-client";
import { passwordMinLength } from "../schemas/credentials.schema";
import { submitSignUp, type FieldErrors } from "../utils/submit-credentials";
import { AuthField } from "./auth-field";
import { withReturnPath } from "../utils/with-return-path";

// `returnPath` must already be validated with safeReturnPath on the server.
export function SignUpForm({ returnPath }: { returnPath: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string>();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setFormError(undefined);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const outcome = await submitSignUp(
      (input) => authClient.signUp.email(input),
      values,
      returnPath,
    );
    if (outcome.kind === "redirect") {
      router.replace(outcome.to);
      router.refresh();
      return;
    }
    setFieldErrors(outcome.kind === "invalid" ? outcome.fieldErrors : {});
    setFormError(outcome.kind === "error" ? outcome.message : undefined);
    setPending(false);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-5">
      {formError ? (
        <p
          role="alert"
          className="rounded-md border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
        >
          {formError}
        </p>
      ) : null}
      <AuthField
        name="name"
        label="Name"
        type="text"
        autoComplete="name"
        required
        maxLength={100}
        error={fieldErrors.name}
      />
      <AuthField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        spellCheck={false}
        required
        error={fieldErrors.email}
      />
      <AuthField
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={passwordMinLength}
        hint={`At least ${passwordMinLength} characters.`}
        error={fieldErrors.password}
      />
      <Button type="submit" size="lg" className="min-h-11" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </Button>
      <p role="status" className="sr-only">
        {pending ? "Creating account" : ""}
      </p>
      <p className="text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={withReturnPath("/login", returnPath)}
          className="font-medium text-link underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
