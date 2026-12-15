import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import Link from "next/link";
import { PaymentPurpose, PaymentStatus, Role, SoldVia, VoucherStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { formatTzs } from "@/lib/packages";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";
import { canManageSiteSales, salesSiteFilter } from "@/lib/sales-scope";
import { summarizeSales, type SalesMethod } from "@/lib/sales-report";

function methodOf(value: string | undefined): SalesMethod {
  if (value === "cash" || value === "online") return value;
  return "all";
}

function hrefFor(siteId: string | undefined, method: SalesMethod) {
  const params = new URLSearchParams();
  if (siteId) params.set("site", siteId);
  if (method !== "all") params.set("method", method);
  const query = params.toString();
  return query ? `/dashboard/sales?${query}` : "/dashboard/sales";
}

async function SalesPanel({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; method?: string }>;
}) {
  const user = await requireUser();
  const t = ui(await getLocale()).dash;
  const query = await searchParams;
  const method = methodOf(query.method);
  const owner = user.role === Role.TENANT_OWNER;
  const sites = await prisma.site.findMany({
    where: salesSiteFilter(user),
    orderBy: { name: "asc" },
    select: { id: true, name: true, organizationId: true },
  });

  let siteId = owner ? query.site : user.assignedSiteId ?? undefined;
  if (query.site && owner) {
    const requested = await prisma.site.findFirst({
      where: { id: query.site, organizationId: user.organizationId },
      select: { id: true, organizationId: true },
    });
    if (!requested || !canManageSiteSales(user, requested)) {
      return (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">
          {t.siteNotOrg}
        </p>
      );
    }
  }
  if (!owner && query.site && query.site !== user.assignedSiteId) {
    return (
      <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">
        {t.assignedSalesOnly}
      </p>
    );
  }
  if (siteId && !sites.some((site) => site.id === siteId)) siteId = undefined;

  const siteWhere = siteId ? { siteId } : { siteId: { in: sites.map((site) => site.id) } };
  const [cashVouchers, onlinePayments] = await Promise.all([
    prisma.voucher.findMany({
      where: {
        organizationId: user.organizationId,
        soldVia: SoldVia.CASH,
        status: { in: [VoucherStatus.ACTIVE, VoucherStatus.EXPIRED] },
        ...siteWhere,
      },
      select: {
        siteId: true,
        cashierId: true,
        site: { select: { name: true } },
        cashier: { select: { name: true } },
        package: { select: { priceTzs: true } },
      },
    }),
    prisma.payment.findMany({
      where: {
        organizationId: user.organizationId,
        purpose: PaymentPurpose.VOUCHER_PURCHASE,
        status: PaymentStatus.COMPLETED,
        ...siteWhere,
      },
      select: {
        amountTzs: true,
        siteId: true,
        site: { select: { name: true } },
      },
    }),
  ]);

  const report = summarizeSales({
    method,
    cash: cashVouchers.map((voucher) => ({
      siteId: voucher.siteId,
      siteName: voucher.site.name,
      cashierId: voucher.cashierId,
      cashierName: voucher.cashier?.name ?? t.staff,
      priceTzs: voucher.package.priceTzs,
    })),
    online: onlinePayments.flatMap((payment) =>
      payment.siteId && payment.site
        ? [{ siteId: payment.siteId, siteName: payment.site.name, amountTzs: payment.amountTzs }]
        : [],
    ),
  });

  const methods: { id: SalesMethod; label: string }[] = [
    { id: "all", label: t.allMethods },
    { id: "cash", label: t.cash },
    { id: "online", label: t.onlineSnippe },
  ];

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#10231f] sm:text-2xl">
          {t.salesTitle}
        </h1>
        <p className="mt-1 text-sm text-[#243833]">{owner ? t.salesOwner : t.salesCashier}</p>
      </div>

      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {methods.map((item) => (
          <Link
            key={item.id}
            href={hrefFor(siteId, item.id)}
            className={`inline-flex min-h-[38px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
              method === item.id
                ? "bg-[#0f6e56] text-white shadow-xs"
                : "bg-white text-[#10231f] hover:bg-white/80"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {owner && sites.length > 1 ? (
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link
            href={hrefFor(undefined, method)}
            className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-sm transition ${
              siteId ? "bg-white text-[#10231f]" : "bg-[#10231f] text-white"
            }`}
          >
            {t.allSites}
          </Link>
          {sites.map((site) => (
            <Link
              key={site.id}
              href={hrefFor(site.id, method)}
              className={`inline-flex min-h-[36px] shrink-0 items-center rounded-full px-3.5 py-1.5 text-sm transition ${
                siteId === site.id ? "bg-[#10231f] text-white" : "bg-white text-[#10231f]"
              }`}
            >
              {site.name}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <article className="panel col-span-2 p-4 sm:col-span-1 sm:p-5">
          <p className="text-xs font-medium text-[#3e524c] sm:text-sm">{t.totalRevenue}</p>
          <p className="mt-1 truncate text-xl font-bold tabular-nums text-[#10231f] sm:text-2xl">
            {formatTzs(report.totalTzs)}
          </p>
        </article>
        <article className="panel p-4 sm:p-5">
          <p className="text-xs font-medium text-[#3e524c] sm:text-sm">{t.cash}</p>
          <p className="mt-1 truncate text-lg font-bold tabular-nums text-[#10231f] sm:text-2xl">
            {formatTzs(report.cashTzs)}
          </p>
          <p className="mt-0.5 text-xs text-[#3e524c]">{t.voucherCount(report.cashCount)}</p>
        </article>
        <article className="panel p-4 sm:p-5">
          <p className="text-xs font-medium text-[#3e524c] sm:text-sm">{t.onlineSnippe}</p>
          <p className="mt-1 truncate text-lg font-bold tabular-nums text-[#10231f] sm:text-2xl">
            {formatTzs(report.onlineTzs)}
          </p>
          <p className="mt-0.5 text-xs text-[#3e524c]">{t.paymentCount(report.onlineCount)}</p>
        </article>
      </div>

      <section className="panel p-4 sm:p-5">
        <h2 className="text-base font-semibold text-[#10231f] sm:text-lg">{t.bySite}</h2>
        {report.sites.length === 0 ? (
          <p className="mt-3 text-sm text-[#243833]">{t.noSales}</p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mt-3 divide-y divide-[#10231f]/8 md:hidden">
              {report.sites.map((site) => (
                <div key={site.siteId} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#10231f]">{site.siteName}</p>
                    <p className="text-xs text-[#3e524c]">
                      {t.sales}: <span className="font-medium tabular-nums">{site.sales}</span>
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold tabular-nums text-[#0f6e56]">
                    {formatTzs(site.revenueTzs)}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="text-[#3e524c]">
                  <tr>
                    <th className="py-2 font-medium">{t.site}</th>
                    <th className="py-2 font-medium">{t.sales}</th>
                    <th className="py-2 font-medium">{t.revenue}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.sites.map((site) => (
                    <tr key={site.siteId} className="border-t border-[#10231f]/8">
                      <td className="py-2.5 font-medium">{site.siteName}</td>
                      <td className="py-2.5 tabular-nums">{site.sales}</td>
                      <td className="py-2.5 font-semibold tabular-nums text-[#0f6e56]">
                        {formatTzs(site.revenueTzs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="panel p-4 sm:p-5">
        <h2 className="text-base font-semibold text-[#10231f] sm:text-lg">{t.cashierPerformance}</h2>
        <p className="mt-1 text-sm text-[#243833]">{t.cashierNote}</p>
        {report.cashiers.length === 0 ? (
          <p className="mt-3 text-sm text-[#243833]">{t.noCashSales}</p>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="mt-3 divide-y divide-[#10231f]/8 md:hidden">
              {report.cashiers.map((cashier) => (
                <div
                  key={`${cashier.cashierId}-${cashier.siteName}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#10231f]">
                      {cashier.cashierName}
                    </p>
                    <p className="truncate text-xs text-[#3e524c]">
                      {cashier.siteName} Â·{" "}
                      <span className="tabular-nums">
                        {cashier.vouchers} {t.vouchers}
                      </span>
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-bold tabular-nums text-[#0f6e56]">
                    {formatTzs(cashier.revenueTzs)}
                  </p>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="text-[#3e524c]">
                  <tr>
                    <th className="py-2 font-medium">{t.cashier}</th>
                    <th className="py-2 font-medium">{t.site}</th>
                    <th className="py-2 font-medium">{t.vouchers}</th>
                    <th className="py-2 font-medium">{t.revenue}</th>
                  </tr>
                </thead>
                <tbody>
                  {report.cashiers.map((cashier) => (
                    <tr
                      key={`${cashier.cashierId}-${cashier.siteName}`}
                      className="border-t border-[#10231f]/8"
                    >
                      <td className="py-2.5 font-medium">{cashier.cashierName}</td>
                      <td className="py-2.5">{cashier.siteName}</td>
                      <td className="py-2.5 tabular-nums">{cashier.vouchers}</td>
                      <td className="py-2.5 font-semibold tabular-nums text-[#0f6e56]">
                        {formatTzs(cashier.revenueTzs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

export default function SalesPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; method?: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SalesPanel searchParams={searchParams} />
    </Suspense>
  );
}