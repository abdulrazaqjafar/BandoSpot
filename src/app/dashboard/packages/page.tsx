import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import Link from "next/link";
import {
  CustomPackageForm,
  DeletePackageButton,
  PresetPackageForm,
} from "@/components/packages/package-forms";
import { accessDeniedMessage } from "@/lib/access";
import { requireOwner } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { formatDuration, formatTzs } from "@/lib/packages";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";

async function PackagesPanel() {
  const user = await requireOwner();
  const locale = await getLocale();
  const t = ui(locale).dash;
  const denied = accessDeniedMessage(user.access, locale);
  const [sites, packages] = await Promise.all([
    prisma.site.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.package.findMany({
      where: { organizationId: user.organizationId },
      orderBy: [{ site: { name: "asc" } }, { priceTzs: "asc" }],
      include: { site: { select: { name: true } }, _count: { select: { vouchers: true } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.packagesTitle}</h1>
        <p className="mt-1 text-sm text-[#243833]">{t.packagesBody}</p>
      </div>

      {denied ? (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">{denied}</p>
      ) : null}

      {sites.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {t.createSiteFirst}{" "}
          <Link href="/dashboard/sites" className="font-medium text-[#0f6e56]">
            {t.goToSites}
          </Link>
        </p>
      ) : (
        <>
          <section className="panel p-5">
            <h2 className="text-lg font-semibold text-[#10231f]">{t.bundles}</h2>
            <p className="mt-1 mb-4 text-sm text-[#243833]">
              {sites.length === 1 ? t.oneSiteBundle(sites[0].name) : t.chooseSiteBundle}
            </p>
            <PresetPackageForm sites={sites} disabled={Boolean(denied)} />
          </section>

          <section className="panel p-5">
            <h2 className="mb-4 text-lg font-semibold text-[#10231f]">{t.customPackage}</h2>
            <CustomPackageForm sites={sites} disabled={Boolean(denied)} />
          </section>
        </>
      )}

      <section className="flex flex-col gap-3">
        {packages.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
            {t.noPackages}
          </p>
        ) : (
          packages.map((internetPackage) => (
            <article key={internetPackage.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#10231f]">{internetPackage.name}</h2>
                  <p className="text-sm text-[#243833]">{internetPackage.site.name}</p>
                </div>
                <p className="text-base font-semibold text-[#0f6e56]">{formatTzs(internetPackage.priceTzs)}</p>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[#3e524c]">{t.duration}</dt>
                  <dd>{formatDuration(internetPackage.durationMins, locale)}</dd>
                </div>
                <div>
                  <dt className="text-[#3e524c]">{t.speed}</dt>
                  <dd>
                    {internetPackage.uploadSpeed} {t.up} · {internetPackage.downloadSpeed} {t.down}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#3e524c]">{t.maxDevices}</dt>
                  <dd>{internetPackage.maxDevices}</dd>
                </div>
                <div>
                  <dt className="text-[#3e524c]">{t.vouchers}</dt>
                  <dd>{internetPackage._count.vouchers}</dd>
                </div>
              </dl>
              <div className="mt-4">
                <DeletePackageButton
                  packageId={internetPackage.id}
                  disabled={Boolean(denied) || internetPackage._count.vouchers > 0}
                />
                {internetPackage._count.vouchers > 0 ? (
                  <p className="mt-2 text-xs text-[#3e524c]">
                    {t.printedKeep}
                  </p>
                ) : null}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <PackagesPanel />
    </Suspense>
  );
}
