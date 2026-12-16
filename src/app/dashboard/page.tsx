import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, BarChart3, CreditCard, Radio, Router, Ticket, Users, Wifi } from "lucide-react";
import { AiHealthBanner } from "@/components/dashboard/ai-health-banner";
import { LiveAnalyticsPanel, type LiveDeviceItem } from "@/components/dashboard/live-analytics-panel";
import { PageLoading } from "@/components/ui/page-loading";
import { isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { loadHealthReport } from "@/lib/ai-insights";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { PaymentStatus, Role, VoucherStatus } from "@prisma/client";

const ONLINE_MS = 5 * 60 * 1000;

async function OverviewPanel() {
  const user = await requireUser();
  const locale = await getLocale();
  const isSw = locale === "sw";
  const t = messages(locale);
  const owner = isOwner(user.role);
  const isCashier = user.role === Role.SITE_CASHIER;
  const cashierSiteId = user.assignedSiteId ?? "unassigned";

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
  thirtyDaysAgo.setHours(0, 0, 0, 0);

  const [report, siteCount, rawSessions, completedPayments, soldActiveCount, unusedStockCount, recentPaidVouchers] = await Promise.all([
    loadHealthReport(user),
    prisma.site.count({
      where: isCashier ? { id: cashierSiteId, organizationId: user.organizationId } : { organizationId: user.organizationId },
    }),
    prisma.deviceSession.findMany({
      where: isCashier
        ? { organizationId: user.organizationId, siteId: cashierSiteId, isOnline: true }
        : { organizationId: user.organizationId, isOnline: true },
      orderBy: { lastSeenAt: "desc" },
      take: 8,
      include: {
        site: { select: { name: true } },
        voucher: {
          select: {
            code: true,
            activatedAt: true,
            expiresAt: true,
            package: { select: { name: true, durationMins: true } },
          },
        },
      },
    }),
    prisma.payment.findMany({
      where: {
        organizationId: user.organizationId,
        status: PaymentStatus.COMPLETED,
        ...(isCashier ? { siteId: cashierSiteId } : {}),
      },
      select: { amountTzs: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.voucher.count({
      where: {
        organizationId: user.organizationId,
        status: { in: [VoucherStatus.ACTIVE, VoucherStatus.EXPIRED] },
        ...(isCashier ? { siteId: cashierSiteId } : {}),
      },
    }),
    prisma.voucher.count({
      where: {
        organizationId: user.organizationId,
        status: VoucherStatus.UNUSED,
        ...(isCashier ? { siteId: cashierSiteId } : {}),
      },
    }),
    prisma.voucher.findMany({
      where: {
        organizationId: user.organizationId,
        status: { in: [VoucherStatus.ACTIVE, VoucherStatus.EXPIRED] },
        ...(isCashier ? { siteId: cashierSiteId } : {}),
      },
      select: { package: { select: { id: true, name: true, priceTzs: true } } },
      take: 200,
    }),
  ]);

  const now = Date.now();
  const liveItems: LiveDeviceItem[] = rawSessions.map((s) => {
    let computedExpiresAt: string | null = null;
    if (s.voucher?.expiresAt) {
      computedExpiresAt = s.voucher.expiresAt.toISOString();
    } else if (s.voucher?.activatedAt && s.voucher.package?.durationMins) {
      computedExpiresAt = new Date(
        s.voucher.activatedAt.getTime() + s.voucher.package.durationMins * 60 * 1000,
      ).toISOString();
    }
    return {
      id: s.id,
      macAddress: s.macAddress,
      ipAddress: s.ipAddress,
      deviceModel: s.deviceModel,
      osName: s.osName,
      siteName: s.site.name,
      voucherCode: s.voucher?.code ?? null,
      packageName: s.voucher?.package?.name ?? null,
      expiresAt: computedExpiresAt,
      online: s.isOnline && now - s.lastSeenAt.getTime() < ONLINE_MS,
      downloadBps: s.downloadBps,
      uploadBps: s.uploadBps,
      signalDbm: s.signalDbm,
      distanceMeters: s.distanceMeters,
      lastSeenAt: s.lastSeenAt.toISOString(),
    };
  });

  const totalRevenueTzs = completedPayments.reduce((sum, p) => sum + (p.amountTzs || 0), 0);
  const activeSessionsNow = liveItems.filter((i) => i.online).length || report.gauges.reduce((sum, g) => sum + g.activeUsers, 0);

  // Jenga mfululizo wa siku 30 za mwisho kwa Revenue Trend
  const dayMap = new Map<string, { label: string; amount: number }>();
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(thirtyDaysAgo);
    d.setDate(thirtyDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    const label = (d.getMonth() + 1) + "-" + String(d.getDate()).padStart(2, "0");
    dayMap.set(key, { label, amount: 0 });
  }
  for (const p of completedPayments) {
    const key = new Date(p.createdAt).toISOString().slice(0, 10);
    const entry = dayMap.get(key);
    if (entry) entry.amount += p.amountTzs || 0;
  }
  const trendPoints = Array.from(dayMap.values());
  const last30Revenue = trendPoints.reduce((acc, pt) => acc + pt.amount, 0);
  const maxTrendVal = Math.max(1, ...trendPoints.map((pt) => pt.amount));

  // Hesabu Top Packages kwa mapato ya vocha
  const pkgMap = new Map<string, { name: string; count: number; revenue: number }>();
  for (const v of recentPaidVouchers) {
    if (!v.package) continue;
    const cur = pkgMap.get(v.package.id) ?? { name: v.package.name, count: 0, revenue: 0 };
    cur.count += 1;
    cur.revenue += v.package.priceTzs || 0;
    pkgMap.set(v.package.id, cur);
  }
  const topPackages = Array.from(pkgMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 4);

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#10231f]/10 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0f6e56]">
            Operations Overview \u00B7 {user.organizationName}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#10231f]">{isSw ? "Takwimu" : "Analytics"}</h1>
          <p className="mt-0.5 text-sm text-[#3e524c]">
            {owner
              ? "Revenue, live sessions, and voucher performance across your hotspot network."
              : t.overview.cashier}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#3e524c]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e7f5ef] px-3 py-1 font-semibold text-[#0c5a47]">
            <Radio className="size-3.5" /> {siteCount} {siteCount === 1 ? "Site" : "Sites"}
          </span>
        </div>
      </div>

      <AiHealthBanner report={report} />

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel flex flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Successful Payments
            </span>
            <CreditCard className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            TSh {totalRevenueTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#3e524c]">{isSw ? "Jumla ya mapato" : "Total revenue"}</p>
        </div>

        <Link href="/dashboard/devices" className="panel group flex flex-col justify-between p-4 transition-all hover:border-[#0f6e56]/40 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              RADIUS Sessions Now
            </span>
            <Users className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            {activeSessionsNow}
          </p>
          <p className="mt-1 flex items-center justify-between text-xs text-[#3e524c]">
            <span>{isSw ? "Waliopo hewani" : "Active online"}</span>
            <ArrowUpRight className="size-3.5 text-[#3e524c]/60 group-hover:text-[#0f6e56]" />
          </p>
        </Link>

        <Link href="/dashboard/vouchers" className="panel group flex flex-col justify-between p-4 transition-all hover:border-[#0f6e56]/40 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Sold + Active Codes
            </span>
            <Ticket className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            {soldActiveCount}
          </p>
          <p className="mt-1 flex items-center justify-between text-xs text-[#3e524c]">
            <span>{isSw ? "Vocha zilizouzwa" : "Vouchers sold"}</span>
            <ArrowUpRight className="size-3.5 text-[#3e524c]/60 group-hover:text-[#0f6e56]" />
          </p>
        </Link>

        <Link href="/dashboard/vouchers" className="panel group flex flex-col justify-between p-4 transition-all hover:border-[#0f6e56]/40 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Ready to Print / Sell
            </span>
            <BarChart3 className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            {unusedStockCount}
          </p>
          <p className="mt-1 flex items-center justify-between text-xs text-[#3e524c]">
            <span>{isSw ? "Akiba isiyotumika" : "Unused stock"}</span>
            <ArrowUpRight className="size-3.5 text-[#3e524c]/60 group-hover:text-[#0f6e56]" />
          </p>
        </Link>
      </div>

      {/* Revenue Trend (30 days) + Top Packages */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="panel p-5 lg:col-span-8">
          <div className="mb-4 flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Mwenendo wa mapato" : "Revenue trend"}</h2>
              <p className="text-xs text-[#3e524c]">{isSw ? "Mapato ya kila siku ? siku 30 zilizopita" : "Daily income ? last 30 days"}</p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#0f6e56]">
              TSh {last30Revenue.toLocaleString()} total
            </span>
          </div>
          <div className="flex h-44 items-end gap-1 rounded-xl border border-[#10231f]/8 bg-[#faf9f6] p-3">
            {trendPoints.map((pt, idx) => {
              const pct = Math.max(4, Math.round((pt.amount / maxTrendVal) * 100));
              return (
                <div key={pt.label + "-" + idx} className="group relative flex h-full flex-1 flex-col justify-end">
                  <div
                    title={pt.label + ": TSh " + pt.amount.toLocaleString()}
                    style={{ height: pct + "%" }}
                    className="w-full rounded-t bg-[#0f6e56]/80 transition-colors group-hover:bg-[#0f6e56]"
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-[#3e524c]">
            <span>{trendPoints[0]?.label ?? ""}</span>
            <span>{trendPoints[14]?.label ?? ""}</span>
            <span>{trendPoints[29]?.label ?? ""}</span>
          </div>
        </section>

        <section className="panel flex flex-col justify-between p-5 lg:col-span-4">
          <div>
            <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Vifurushi bora" : "Top packages"}</h2>
            <p className="text-xs text-[#3e524c]">{isSw ? "Vinavyouzwa zaidi kwa mapato" : "Best sellers by revenue"}</p>
          </div>
          {topPackages.length === 0 ? (
            <div className="my-6 rounded-xl border border-dashed border-[#10231f]/15 bg-[#faf9f6] p-4 text-center text-xs text-[#3e524c]">
              No sales yet. Generate cash stock or wait for portal payments.
            </div>
          ) : (
            <ul className="my-4 flex flex-col gap-2.5">
              {topPackages.map((pkg) => (
                <li key={pkg.name} className="flex items-center justify-between rounded-xl bg-[#f7f4ee] px-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#10231f]">{pkg.name}</p>
                    <p className="text-[#3e524c]">{pkg.count} sold</p>
                  </div>
                  <span className="font-mono font-bold text-[#0f6e56]">
                    TSh {pkg.revenue.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/dashboard/packages"
            className="text-xs font-semibold text-[#0f6e56] hover:underline"
          >
            Manage packages \u2192
          </Link>
        </section>
      </div>

      {/* Quick Action Cards: Cash Vouchers & Router Setup */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="panel flex flex-col justify-between gap-4 p-5">
          <div>
            <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f5ef] text-[#0f6e56]">
              <Ticket className="size-4" />
            </div>
            <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Vocha za taslimu" : "Cash vouchers"}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#3e524c]">
              Generate unused stock and print A4 / thermal cut sheets for counter sales.
            </p>
          </div>
          <div>
            <Link
              href="/dashboard/vouchers"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f6e56] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0c5a47]"
            >
              Open generator
            </Link>
          </div>
        </div>

        <div className="panel flex flex-col justify-between gap-4 p-5">
          <div>
            <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#e7f5ef] text-[#0f6e56]">
              <Router className="size-4" />
            </div>
            <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Mipangilio ya router" : "Router setup"}</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#3e524c]">
              Provision MikroTik Hotspot, walled garden, and RADIUS from one script.
            </p>
          </div>
          <div>
            <Link
              href="/dashboard/sites"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#10231f]/20 bg-white px-4 py-2 text-xs font-semibold text-[#10231f] transition hover:bg-[#f7f4ee]"
            >
              Open Router Setup
            </Link>
          </div>
        </div>
      </div>

      {/* Live User Analytics (Speed, Muda Uliosalia, Umbali & Ondoa Access) */}
      <section className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#10231f]">
            <Wifi className="size-4 text-[#0f6e56]" /> Live User Analytics (Kasi & Umbali)
          </h2>
          <Link href="/dashboard/devices" className="text-xs font-semibold text-[#0f6e56] hover:underline">
            Ona wote \u2192
          </Link>
        </div>
        <LiveAnalyticsPanel initialItems={liveItems} compact />
      </section>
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
