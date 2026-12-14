"use client";

import { usePathname } from "next/navigation";
import { setLocale } from "@/app/actions/locale";
import type { Locale } from "@/lib/i18n";

export function LanguageSwitch({ locale, tone = "light" }: { locale: Locale; tone?: "light" | "dark" }) {
  const pathname = usePathname();
  const active = tone === "dark" ? "bg-[#e8a317] text-[#10231f]" : "bg-[#0f6e56] text-white";
  const idle = tone === "dark" ? "text-[#f4f1ea]" : "text-[#10231f]";
  const frame = tone === "dark" ? "border-white/25" : "border-[#10231f]/15 bg-white";

  return (
    <form action={setLocale} className={`flex rounded-full border p-0.5 text-xs font-semibold ${frame}`}>
      <input type="hidden" name="next" value={pathname} />
      <button
        type="submit"
        name="locale"
        value="en"
        aria-pressed={locale === "en"}
        className={`rounded-full px-2.5 py-1 ${locale === "en" ? active : idle}`}
      >
        English
      </button>
      <button
        type="submit"
        name="locale"
        value="sw"
        aria-pressed={locale === "sw"}
        className={`rounded-full px-2.5 py-1 ${locale === "sw" ? active : idle}`}
      >
        Kiswahili
      </button>
    </form>
  );
}
