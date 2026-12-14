import { Suspense } from "react";
import Link from "next/link";
import { Radio, Smartphone, Sparkles } from "lucide-react";
import { AiHealthBanner } from "@/components/dashboard/ai-health-banner";
import { PageLoading } from "@/components/ui/page-loading";
import { isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { loadHealthReport } from "@/lib/ai-insights";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

async function OverviewPanel() {
  const user = await requireUser();
  const t = messages(await getLocale());
  const owner = isOwner(user.role);
  const [report, siteCount] = await Promise.all([
    loadHealthReport(user),
    prisma.site.count({
      where:
        user.role === Role.SITE_CASHIER
          ? { id: user.assignedSiteId ?? "unassigned", organizationId: user.organizationId }
          : { organizationId: user.organizationId },
    }),
  ]);
  const activeUsers = report.gauges.reduce((sum, gauge) => sum + gauge.activeUsers, 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.overview.title}</h1>
        <p className="mt-1 text-sm text-[#243833]">
          {owner ? t.overview.owner(user.organizationName) : t.overview.cashier}
        </p>
      </div>
      <AiHealthBanner report={report} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Link href="/dashboard/sites" className="panel p-5">
          <p className="flex items-center gap-2 text-sm text-[#3e524c]">
            <Radio className="size-4 text-[#0f6e56]" />
            {t.overview.sites}
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#10231f]">{siteCount}</p>
        </Link>
        <Link href="/dashboard/devices" className="panel p-5">
          <p className="flex items-center gap-2 text-sm text-[#3e524c]">
            <Smartphone className="size-4 text-[#0f6e56]" />
            {t.overview.clients}
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#10231f]">{activeUsers}</p>
        </Link>
        <Link href="/dashboard/ai-insights" className="panel p-5">
          <p className="flex items-center gap-2 text-sm text-[#3e524c]">
            <Sparkles className="size-4 text-[#0f6e56]" />
            {t.overview.alerts}
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#10231f]">{report.alerts.length}</p>
        </Link>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <OverviewPanel />
    </Suspense>
  );
}
