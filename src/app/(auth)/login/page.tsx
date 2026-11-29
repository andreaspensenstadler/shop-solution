import type { Metadata } from "next";
import { headers } from "next/headers";

import {
  AuthPageShell,
  SignedInNotice,
  SignInForm,
  safeReturnPath,
} from "@/features/admin-identity";
import { readShopActor } from "@/features/admin-identity/server";

export const metadata: Metadata = { title: "Sign in · Shop Solution" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const returnPath = safeReturnPath((await searchParams).next);
  const actor = await readShopActor(await headers());
  return (
    <AuthPageShell
      title="Sign in"
      description="Use your Shop Solution account to continue."
    >
      {actor.kind === "authenticated" ? (
        <SignedInNotice returnPath={returnPath} />
      ) : (
        <SignInForm returnPath={returnPath} />
      )}
    </AuthPageShell>
  );
}
