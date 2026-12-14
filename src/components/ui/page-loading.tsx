"use client";

import { Loader2 } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { messages } from "@/lib/i18n";

export function PageLoading() {
  const label = messages(useLocale()).loadingPage;
  return (
    <div className="flex flex-col gap-4" role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-sm font-semibold text-[#0f6e56]">
        <Loader2 className="size-4 animate-spin" />
        {label}
      </p>
      <div className="h-8 w-48 animate-pulse rounded-lg bg-[#10231f]/10" />
      <div className="h-28 animate-pulse panel" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse panel" />
        <div className="h-24 animate-pulse panel" />
        <div className="h-24 animate-pulse panel" />
      </div>
    </div>
  );
}
