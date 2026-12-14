import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import Link from "next/link";
import { GenerateVouchersForm } from "@/components/vouchers/generate-vouchers-form";
import { accessDeniedMessage, isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { formatTzs, formatWhen } from "@/lib/packages";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";
import { salesSiteFilter } from "@/lib/sales-scope";
import { listCashBatches } from "@/lib/voucher-batches";

async function VouchersPanel() {
  const user = await requireUser();
  const locale = await getLocale();
  const t = ui(locale).dash;
  const owner = isOwner(user.role);
  const denied = accessDeniedMessage(user.access, locale);
  const [sites, batches] = await Promise.all([
    prisma.site.findMany({
      where: salesSiteFilter(user),
      orderBy: { name: "asc" },
      include: {
        packages: {
          orderBy: { priceTzs: "asc" },
          select: { id: true, name: true, priceTzs: true, durationMins: true },
        },
      },
    }),
    listCashBatches(user),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.vouchersTitle}</h1>
        <p className="mt-1 text-sm text-[#243833]">{owner ? t.vouchersOwner : t.vouchersCashier}</p>
      </div>

      {denied ? (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">{denied}</p>
      ) : null}

      {sites.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {owner ? t.createSiteVouchers : t.noSitesCashier}
        </p>
      ) : (
        sites.map((site) => (
          <section key={site.id} className="panel p-5">
            <h2 className="text-lg font-semibold text-[#10231f]">{site.name}</h2>
            <p className="text-sm text-[#243833]">{site.location}</p>
            {site.packages.length === 0 ? (
              <p className="mt-4 text-sm text-[#243833]">
                {owner ? (
                  <>
                    {t.noPackagesLink}{" "}
                    <Link href="/dashboard/packages" className="font-medium text-[#0f6e56]">
                      {t.addPackage}
                    </Link>
                  </>
                ) : (
                  t.askOwner
                )}
              </p>
            ) : (
              <GenerateVouchersForm packages={site.packages} disabled={Boolean(denied)} />
            )}
          </section>
        ))
      )}

      <section className="panel p-5">
        <h2 className="text-lg font-semibold text-[#10231f]">{t.cashBatches}</h2>
        {batches.length === 0 ? (
          <p className="mt-3 text-sm text-[#243833]">{t.noCashVouchers}</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#10231f]/10">
            {batches.slice(0, 20).map((batch) => (
              <li key={batch.batchId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-[#10231f]">
                    {batch.count} × {batch.packageName} · {formatTzs(batch.priceTzs)}
                  </p>
                  <p className="text-xs text-[#3e524c]">
                    {batch.siteName} · {t.cash} · {batch.cashierName}
                    {batch.createdAt ? ` · ${formatWhen(batch.createdAt, locale)}` : ""}
                  </p>
                </div>
                <Link
                  href={`/dashboard/vouchers/print?batch=${batch.batchId}`}
                  className="rounded-full bg-[#0f6e56] px-3 py-1 text-xs font-semibold text-white"
                >
                  {t.print}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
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
