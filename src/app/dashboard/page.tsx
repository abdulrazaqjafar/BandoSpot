import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, Radio, Smartphone, Sparkles } from "lucide-react";
import { AiHealthBanner } from "@/components/dashboard/ai-health-banner";
import { LiveAnalyticsPanel } from "@/components/dashboard/live-analytics-panel";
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
  const [report, siteCount, rawSessions] = await Promise.all([
    loadHealthReport(user),
    prisma.site.count({
      where:
        user.role === Role.SITE_CASHIER
          ? { id: user.assignedSiteId ?? "unassigned", organizationId: user.organizationId }
          : { organizationId: user.organizationId },
    }),
    prisma.deviceSession.findMany({
      where:
        user.role === Role.SITE_CASHIER
          ? { organizationId: user.organizationId, siteId: user.assignedSiteId ?? "unassigned", isOnline: true }
          : { organizationId: user.organizationId, isOnline: true },
      orderBy: { lastSeenAt: "desc" },
      take: 8,
      include: {
        site: { select: { name: true } },
        voucher: { select: { code: true } },
      },
    }),
  ]);
  const now = Date.now();
  const liveItems = rawSessions.map((s) => ({
    id: s.id,
    macAddress: s.macAddress,
    ipAddress: s.ipAddress,
    deviceModel: s.deviceModel,
    osName: s.osName,
    siteName: s.site.name,
    voucherCode: s.voucher?.code ?? null,
    online: s.isOnline && now - s.lastSeenAt.getTime() < 5 * 60 * 1000,
    downloadBps: s.downloadBps,
    uploadBps: s.uploadBps,
    signalDbm: s.signalDbm,
    distanceMeters: s.distanceMeters,
    lastSeenAt: s.lastSeenAt.toISOString(),
  }));
  const activeUsers = report.gauges.reduce((sum, gauge) => sum + gauge.activeUsers, 0);

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#10231f] sm:text-2xl">
          {t.overview.title}
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-[#243833]">
          {owner ? t.overview.owner(user.organizationName) : t.overview.cashier}
        </p>
      </div>

      <AiHealthBanner report={report} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Link
          href="/dashboard/sites"
          className="panel group flex flex-col justify-between p-4 transition-all hover:border-[#0f6e56]/40 active:scale-[0.99] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-medium text-[#3e524c] sm:text-sm">
              <Radio className="size-4 shrink-0 text-[#0f6e56]" />
              <span className="truncate">{t.overview.sites}</span>
            </p>
            <ArrowUpRight className="size-4 shrink-0 text-[#3e524c]/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f6e56]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#10231f] sm:mt-3 sm:text-3xl">
            {siteCount}
          </p>
        </Link>

        <Link
          href="/dashboard/devices"
          className="panel group flex flex-col justify-between p-4 transition-all hover:border-[#0f6e56]/40 active:scale-[0.99] sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-medium text-[#3e524c] sm:text-sm">
              <Smartphone className="size-4 shrink-0 text-[#0f6e56]" />
              <span className="truncate">{t.overview.clients}</span>
            </p>
            <ArrowUpRight className="size-4 shrink-0 text-[#3e524c]/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f6e56]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#10231f] sm:mt-3 sm:text-3xl">
            {activeUsers}
          </p>
        </Link>

        <Link
          href="/dashboard/ai-insights"
          className="panel group col-span-2 flex flex-col justify-between p-4 transition-all hover:border-[#0f6e56]/40 active:scale-[0.99] sm:col-span-1 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-xs font-medium text-[#3e524c] sm:text-sm">
              <Sparkles className="size-4 shrink-0 text-[#0f6e56]" />
              <span className="truncate">{t.overview.alerts}</span>
            </p>
            <ArrowUpRight className="size-4 shrink-0 text-[#3e524c]/50 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0f6e56]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#10231f] sm:mt-3 sm:text-3xl">
            {report.alerts.length}
          </p>
        </Link>
      </div>

      {owner && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#10231f]">
              Live User Analytics (Kasi & Umbali)
            </h2>
            <Link
              href="/dashboard/devices"
              className="text-xs font-semibold text-[#0f6e56] hover:underline"
            >
              Ona wote ?
            </Link>
          </div>
          <LiveAnalyticsPanel initialItems={liveItems} compact />
        </section>
      )}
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