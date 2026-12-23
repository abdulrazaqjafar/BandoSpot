import { Suspense } from "react";
import { AdminLoginScreen } from "@/components/auth/admin-auth-screen";
import { PageLoading } from "@/components/ui/page-loading";

async function AdminLoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next?.startsWith("/dashboard") ? params.next : undefined;
  return <AdminLoginScreen next={next} />;
}

export default function AdminPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-[#eae6f2] px-4 py-12">
          <PageLoading />
        </div>
      }
    >
      <AdminLoginContent searchParams={searchParams} />
    </Suspense>
  );
}