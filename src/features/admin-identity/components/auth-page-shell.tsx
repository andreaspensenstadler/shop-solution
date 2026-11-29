import type { ReactNode } from "react";

import { ProjectHeader } from "@/shared/components/project-header";
import { Card, CardContent } from "@/shared/components/ui/card";

// Page frame shared by /login and /signup: narrow form column on a card.
export function AuthPageShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <>
      <ProjectHeader />
      <main className="mx-auto w-full max-w-md px-5 py-10 sm:px-8 sm:py-16">
        <h1 className="font-display text-4xl tracking-tight">{title}</h1>
        <p className="mt-3 text-muted-foreground">{description}</p>
        <Card className="mt-8">
          <CardContent className="p-5 sm:p-6">{children}</CardContent>
        </Card>
      </main>
    </>
  );
}
