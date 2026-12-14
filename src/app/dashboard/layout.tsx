import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { Sidebar } from "@/components/dashboard/sidebar";
import { PageLoading } from "@/components/ui/page-loading";

async function DashboardFrame({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-screen flex-col bg-[#efeae1] print:block print:bg-white md:flex-row">
      <Sidebar user={user} />
      <div className="min-w-0 flex-1 print:bg-white">
        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 print:max-w-none print:px-0 print:py-0">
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
        <div className="bg-[#f4f1ea] px-4 py-12">
          <PageLoading />
        </div>
      }
    >
      <DashboardFrame>{children}</DashboardFrame>
    </Suspense>
  );
}
