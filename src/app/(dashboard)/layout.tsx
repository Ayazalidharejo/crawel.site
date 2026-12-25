import { Suspense } from "react";
import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";
import { LoadingState } from "@/components/ui";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<LoadingState label="Loading your workspace…" />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
