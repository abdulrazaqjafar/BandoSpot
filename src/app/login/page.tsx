import { Suspense } from "react";
import { LoginScreen } from "@/components/auth/auth-screens";
import { PageLoading } from "@/components/ui/page-loading";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next?.startsWith("/dashboard") ? params.next : undefined;
  return <LoginScreen next={next} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-[#f4f1ea] px-4 py-12">
          <PageLoading />
        </div>
      }
    >
      <LoginContent searchParams={searchParams} />
    </Suspense>
  );
}
