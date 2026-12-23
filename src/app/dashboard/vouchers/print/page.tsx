import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import Link from "next/link";
import { VoucherSheet } from "@/components/vouchers/voucher-sheet";
import { guardTenantDashboard } from "@/lib/platform-admin-dashboard";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { formatTzs, formatWhen } from "@/lib/packages";
import { prisma } from "@/lib/prisma";
import { listCashBatches } from "@/lib/voucher-batches";
import { Role } from "@prisma/client";

const MULT = "\u00D7";
const SEP = " \u00B7 ";

async function PrintPanel({ searchParams }: { searchParams: Promise<{ batch?: string }> }) {
  const user = await guardTenantDashboard();
  const locale = await getLocale();
  const t = ui(locale).dash;
  const batchId = (await searchParams).batch;

  if (!batchId) {
    const batches = await listCashBatches(user);
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.printTitle}</h1>
        {batches.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
            <Link href="/dashboard/vouchers" className="font-medium text-[#0f6e56]">
              {t.vouchersTitle}
            </Link>
          </p>
        ) : (
          <ul className="panel divide-y divide-[#10231f]/10 px-5">
            {batches.slice(0, 20).map((batch) => (
              <li key={batch.batchId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-[#10231f]">
                    {batch.count} {MULT} {batch.packageName}{SEP}{formatTzs(batch.priceTzs)}
                  </p>
                  <p className="text-xs text-[#3e524c]">
                    {batch.siteName}
                    {batch.createdAt ? SEP + formatWhen(batch.createdAt, locale) : ""}
                  </p>
                </div>
                <Link
                  href={"/dashboard/vouchers/print?batch=" + encodeURIComponent(batch.batchId)}
                  className="text-sm font-semibold text-[#0f6e56]"
                >
                  {t.open}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  const vouchers = await prisma.voucher.findMany({
    where: {
      batchId,
      organizationId: user.organizationId,
      soldVia: "CASH",
      ...(user.role === Role.SITE_CASHIER
        ? { siteId: user.assignedSiteId ?? "unassigned" }
        : {}),
    },
    orderBy: { code: "asc" },
    include: {
      site: { select: { name: true } },
      package: { select: { name: true, priceTzs: true, durationMins: true } },
    },
  });

  if (vouchers.length === 0) {
    return (
      <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">
        {t.vouchersUnavailable}{" "}
        <Link href="/dashboard/vouchers" className="font-medium underline">
          {t.backVouchers}
        </Link>
      </p>
    );
  }

  const first = vouchers[0];

  return (
    <VoucherSheet
      brandName={user.organizationName}
      siteName={first.site.name}
      packageName={first.package.name}
      priceTzs={first.package.priceTzs}
      durationMins={first.package.durationMins}
      batchId={batchId}
      codes={vouchers.map((voucher) => voucher.code)}
    />
  );
}

export default function PrintVouchersPage({
  searchParams,
}: {
  searchParams: Promise<{ batch?: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <PrintPanel searchParams={searchParams} />
    </Suspense>
  );
}
