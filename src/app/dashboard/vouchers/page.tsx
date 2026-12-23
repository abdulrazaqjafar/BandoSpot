import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import {
  VouchersCatalogView,
  type VoucherBatchItem,
  type VoucherCodeRow,
} from "@/components/vouchers/vouchers-catalog-view";
import { accessDeniedMessage, isOwner } from "@/lib/access";
import { guardTenantDashboard } from "@/lib/platform-admin-dashboard";
import { getLocale } from "@/lib/locale";
import { formatTzs, formatWhen } from "@/lib/packages";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";
import { salesSiteFilter } from "@/lib/sales-scope";
import { listCashBatches } from "@/lib/voucher-batches";
import { Role, VoucherStatus } from "@prisma/client";

async function VouchersPanel() {
  const user = await guardTenantDashboard();
  const locale = await getLocale();
  const t = ui(locale).dash;
  const owner = isOwner(user.role);
  const denied = accessDeniedMessage(user.access, locale);
  const siteScope = salesSiteFilter(user);
  const voucherScope = {
    organizationId: user.organizationId,
    ...(user.role === Role.SITE_CASHIER
      ? { siteId: user.assignedSiteId ?? "unassigned" }
      : {}),
  };

  const [sites, batches, recentVouchers, unusedCount, activeCount, expiredCount] = await Promise.all([
    prisma.site.findMany({
      where: siteScope,
      orderBy: { name: "asc" },
      include: {
        packages: {
          orderBy: { priceTzs: "asc" },
          select: { id: true, name: true, priceTzs: true, durationMins: true },
        },
      },
    }),
    listCashBatches(user),
    prisma.voucher.findMany({
      where: voucherScope,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        site: { select: { name: true } },
        package: { select: { name: true, priceTzs: true } },
      },
    }),
    prisma.voucher.count({
      where: { ...voucherScope, status: VoucherStatus.UNUSED },
    }),
    prisma.voucher.count({
      where: { ...voucherScope, status: VoucherStatus.ACTIVE },
    }),
    prisma.voucher.count({
      where: { ...voucherScope, status: VoucherStatus.EXPIRED },
    }),
  ]);

  const batchItems: VoucherBatchItem[] = batches.map((b) => ({
    batchId: b.batchId,
    count: b.count,
    packageName: b.packageName,
    priceLabel: formatTzs(b.priceTzs),
    siteName: b.siteName,
    cashierName: b.cashierName,
    createdLabel: b.createdAt ? formatWhen(b.createdAt, locale) : "",
  }));

  const voucherRows: VoucherCodeRow[] = recentVouchers.map((v) => ({
    id: v.id,
    code: v.code,
    status: String(v.status),
    soldVia: String(v.soldVia),
    packageName: v.package.name,
    priceTzs: v.package.priceTzs,
    siteId: v.siteId,
    siteName: v.site.name,
    activatedLabel: v.activatedAt ? formatWhen(v.activatedAt, locale) : "",
    expiresLabel: v.expiresAt ? formatWhen(v.expiresAt, locale) : "",
  }));

  return (
    <div className="flex flex-col gap-6">
      {denied ? (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">{denied}</p>
      ) : null}

      {sites.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {owner ? t.createSiteVouchers : t.noSitesCashier}
        </p>
      ) : (
        <VouchersCatalogView
          sites={sites}
          batches={batchItems}
          vouchers={voucherRows}
          counts={{ unused: unusedCount, active: activeCount, expired: expiredCount }}
          disabled={Boolean(denied)}
          owner={owner}
          copy={{
            subtitle: owner ? t.vouchersOwner : t.vouchersCashier,
            noPackagesLink: t.noPackagesLink,
            addPackage: t.addPackage,
            askOwner: t.askOwner,
            cashBatches: t.cashBatches,
            noCashVouchers: t.noCashVouchers,
            cash: t.cash,
            print: t.print,
          }}
        />
      )}
    </div>
  );
}

export default function VouchersPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <VouchersPanel />
    </Suspense>
  );
}
