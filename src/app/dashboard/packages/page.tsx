import { Suspense } from "react";
import Link from "next/link";
import { PageLoading } from "@/components/ui/page-loading";
import {
  PackagesCatalogView,
  type PackageTableItem,
} from "@/components/packages/packages-catalog-view";
import { accessDeniedMessage } from "@/lib/access";
import { guardTenantOwner } from "@/lib/platform-admin-dashboard";
import { getLocale } from "@/lib/locale";
import { formatDuration } from "@/lib/packages";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";

async function PackagesPanel() {
  const user = await guardTenantOwner();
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

  const items: PackageTableItem[] = packages.map((pkg) => ({
    id: pkg.id,
    name: pkg.name,
    siteId: pkg.siteId,
    siteName: pkg.site.name,
    priceTzs: pkg.priceTzs,
    durationMins: pkg.durationMins,
    durationLabel: formatDuration(pkg.durationMins, locale),
    uploadSpeed: pkg.uploadSpeed,
    downloadSpeed: pkg.downloadSpeed,
    maxDevices: pkg.maxDevices,
    vouchersCount: pkg._count.vouchers,
  }));

  return (
    <div className="flex flex-col gap-6">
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
        <PackagesCatalogView
          sites={sites}
          packages={items}
          disabled={Boolean(denied)}
          copy={{
            bundles: t.bundles,
            customPackage: t.customPackage,
            noPackages: t.noPackages,
            printedKeep: t.printedKeep,
            sitePrompt: sites.length === 1 ? t.oneSiteBundle(sites[0].name) : t.chooseSiteBundle,
            packagesBody: t.packagesBody,
          }}
        />
      )}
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
