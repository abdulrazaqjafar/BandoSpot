import { Suspense } from "react";
import { RegisterScreen } from "@/components/auth/auth-screens";
import { PageLoading } from "@/components/ui/page-loading";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-[#f4f1ea] px-4 py-12">
          <PageLoading />
        </div>
      }
    >
      <RegisterScreen />
    </Suspense>
  );
}
