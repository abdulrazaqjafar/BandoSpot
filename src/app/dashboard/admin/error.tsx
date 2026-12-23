"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function AdminConsoleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin console error:", error);
  }, [error]);

  return (
    <div className="rounded-2xl border border-red-200 bg-white p-6">
      <h2 className="text-lg font-bold text-[#10231f]">Platform admin could not load</h2>
      <p className="mt-2 text-sm text-[#10231f]/70">
        Try again. If this persists, confirm production env vars (DATABASE_URL, AUTH_SECRET, ADMIN_EMAIL)
        on Vercel match your .env, then redeploy.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-xl bg-[#1f1440] px-4 py-2 text-sm font-semibold text-[#f8efd6]"
        >
          Retry
        </button>
        <Link href="/admin" className="rounded-xl border border-[#10231f]/20 px-4 py-2 text-sm font-semibold">
          Back to admin login
        </Link>
      </div>
    </div>
  );
}