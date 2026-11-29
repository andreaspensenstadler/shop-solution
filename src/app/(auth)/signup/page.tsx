import type { Metadata } from "next";
import { headers } from "next/headers";

import {
  AuthPageShell,
  SignedInNotice,
  SignUpForm,
  safeReturnPath,
} from "@/features/admin-identity";
import { readShopActor } from "@/features/admin-identity/server";

export const metadata: Metadata = { title: "Create account · Shop Solution" };

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const returnPath = safeReturnPath((await searchParams).next);
  const actor = await readShopActor(await headers());
  return (
    <AuthPageShell
      title="Create account"
      description="Sign up to shop, track orders and manage your account."
    >
      {actor.kind === "authenticated" ? (
        <SignedInNotice returnPath={returnPath} />
      ) : (
        <SignUpForm returnPath={returnPath} />
      )}
    </AuthPageShell>
  );
}
