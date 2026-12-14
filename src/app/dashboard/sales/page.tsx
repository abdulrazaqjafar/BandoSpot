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
        status: { not: VoucherStatus.PENDING },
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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.salesTitle}</h1>
        <p className="mt-1 text-sm text-[#243833]">{owner ? t.salesOwner : t.salesCashier}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {methods.map((item) => (
          <Link
            key={item.id}
            href={hrefFor(siteId, item.id)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              method === item.id ? "bg-[#0f6e56] text-white" : "bg-white text-[#10231f]"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {owner && sites.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          <Link
            href={hrefFor(undefined, method)}
            className={`rounded-full px-3 py-1.5 text-sm ${siteId ? "bg-white text-[#10231f]" : "bg-[#10231f] text-white"}`}
          >
            {t.allSites}
          </Link>
          {sites.map((site) => (
            <Link
              key={site.id}
              href={hrefFor(site.id, method)}
              className={`rounded-full px-3 py-1.5 text-sm ${
                siteId === site.id ? "bg-[#10231f] text-white" : "bg-white text-[#10231f]"
              }`}
            >
              {site.name}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <article className="panel p-5">
          <p className="text-sm text-[#3e524c]">{t.totalRevenue}</p>
          <p className="mt-1 text-2xl font-semibold text-[#10231f]">{formatTzs(report.totalTzs)}</p>
        </article>
        <article className="panel p-5">
          <p className="text-sm text-[#3e524c]">{t.cash}</p>
          <p className="mt-1 text-2xl font-semibold text-[#10231f]">{formatTzs(report.cashTzs)}</p>
          <p className="text-xs text-[#3e524c]">{t.voucherCount(report.cashCount)}</p>
        </article>
        <article className="panel p-5">
          <p className="text-sm text-[#3e524c]">{t.onlineSnippe}</p>
          <p className="mt-1 text-2xl font-semibold text-[#10231f]">{formatTzs(report.onlineTzs)}</p>
          <p className="text-xs text-[#3e524c]">{t.paymentCount(report.onlineCount)}</p>
        </article>
      </div>

      <section className="panel p-5">
        <h2 className="text-lg font-semibold text-[#10231f]">{t.bySite}</h2>
        {report.sites.length === 0 ? (
          <p className="mt-3 text-sm text-[#243833]">{t.noSales}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-sm">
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
                    <td className="py-2">{site.siteName}</td>
                    <td className="py-2">{site.sales}</td>
                    <td className="py-2">{formatTzs(site.revenueTzs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel p-5">
        <h2 className="text-lg font-semibold text-[#10231f]">{t.cashierPerformance}</h2>
        <p className="mt-1 text-sm text-[#243833]">{t.cashierNote}</p>
        {report.cashiers.length === 0 ? (
          <p className="mt-3 text-sm text-[#243833]">{t.noCashSales}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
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
                  <tr key={`${cashier.cashierId}-${cashier.siteName}`} className="border-t border-[#10231f]/8">
                    <td className="py-2">{cashier.cashierName}</td>
                    <td className="py-2">{cashier.siteName}</td>
                    <td className="py-2">{cashier.vouchers}</td>
                    <td className="py-2">{formatTzs(cashier.revenueTzs)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
