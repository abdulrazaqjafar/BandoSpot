import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { Sidebar } from "@/components/dashboard/sidebar";
import { SessionGuard } from "@/components/dashboard/session-guard";
import { PageLoading } from "@/components/ui/page-loading";

export const instant = false;

async function DashboardFrame({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col bg-[#efeae1] print:block print:bg-white md:flex-row">
      <SessionGuard logoutAction={logout} />
      <Sidebar user={user} />
      <div className="min-w-0 flex-1 print:bg-white">
        <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-9 lg:px-10 print:max-w-none print:px-0 print:py-0">
          {children}
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#f4f1ea] px-4 py-12">
          <PageLoading />
        </div>
      }
    >
      <DashboardFrame>{children}</DashboardFrame>
    </Suspense>
  );
}