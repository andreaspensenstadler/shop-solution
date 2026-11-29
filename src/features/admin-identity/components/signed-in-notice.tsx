import Link from "next/link";

import { Button } from "@/shared/components/ui/button";
import { SignOutButton } from "./sign-out-button";

// Shown on /login and /signup when a session already exists.
export function SignedInNotice({ returnPath }: { returnPath: string }) {
  return (
    <div className="grid gap-4">
      <p role="status">You are already signed in.</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button asChild size="lg" className="min-h-11">
          <Link href={returnPath}>Continue</Link>
        </Button>
        <SignOutButton size="lg" className="min-h-11" />
      </div>
    </div>
  );
}
