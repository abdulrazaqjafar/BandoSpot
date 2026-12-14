import Link from "next/link";
import type { HealthReport } from "@/lib/ai-advisor";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function AiHealthBanner({ report }: { report: HealthReport }) {
  const t = messages(await getLocale()).health;
  const openIssues = report.alerts.length;
  const tone = report.healthy ? "bg-[#e7f5ef] text-[#0c5a47]" : "bg-[#f8efe0] text-[#6b4a12]";

  return (
    <section className={`rounded-2xl px-5 py-4 ${tone}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide">{t.label}</p>
          <p className="mt-1 text-sm font-medium">{report.summary}</p>
        </div>
        <Link href="/dashboard/ai-insights" className="text-sm font-semibold underline">
          {openIssues === 0 ? t.open : t.openCount(openIssues)}
        </Link>
      </div>
    </section>
  );
}
