import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import Link from "next/link";
import { CreateSiteForm, ManageSiteForm } from "@/components/sites/site-forms";
import { accessDeniedMessage, isOwner } from "@/lib/access";
import { guardTenantDashboard } from "@/lib/platform-admin-dashboard";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";
import { salesSiteFilter } from "@/lib/sales-scope";
import { PageHeader } from "@/components/ui/page-header";

async function SitesPanel() {
  const user = await guardTenantDashboard();
  const locale = await getLocale();
  const t = ui(locale).dash;
  const owner = isOwner(user.role);
  const denied = accessDeniedMessage(user.access, locale);
  const sites = await prisma.site.findMany({
    where: salesSiteFilter(user),
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { cashiers: true } } },
  });

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="BandoSpot"
        title={t.sitesTitle}
        description={owner ? t.sitesOwner : t.sitesCashier}
      />

      {denied ? (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">{denied}</p>
      ) : null}

      {owner ? (
        <section className="panel p-5">
          <h2 className="mb-4 text-lg font-semibold text-[#10231f]">{t.newSite}</h2>
          <CreateSiteForm disabled={Boolean(denied)} />
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        {sites.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
            {owner ? t.noSitesOwner : t.noSitesCashier}
          </p>
        ) : (
          sites.map((site) => (
            <article key={site.id} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#10231f]">{site.name}</h2>
                  <p className="text-sm text-[#243833]">{site.location}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#e7f5ef] px-3 py-1 text-xs font-semibold text-[#0c5a47]">
                    MikroTik · {site.routerModel}
                  </span>
                  {owner ? (
                    <Link
                      href={`/dashboard/sites/${site.id}/setup`}
                      className="rounded-full bg-[#0f6e56] px-3 py-1 text-xs font-semibold text-white"
                    >
                      {t.setupRouter}
                    </Link>
                  ) : null}
                </div>
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-[#3e524c]">{t.nasId}</dt>
                  <dd className="font-mono font-medium">{site.nasIdentifier}</dd>
                </div>
                {owner ? (
                  <div>
                    <dt className="text-[#3e524c]">{t.radiusSecret}</dt>
                    <dd className="font-mono break-all font-medium">{site.radiusSecret}</dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-[#3e524c]">{t.recommendedUsers}</dt>
                  <dd>{site.maxRecommendedUsers}</dd>
                </div>
                <div>
                  <dt className="text-[#3e524c]">{t.ttl}</dt>
                  <dd>{site.ttlProtection ? t.on : t.off}</dd>
                </div>
                {owner ? (
                  <div>
                    <dt className="text-[#3e524c]">{t.cashiers}</dt>
                    <dd>{site._count.cashiers}</dd>
                  </div>
                ) : null}
              </dl>
              {owner ? (
                <ManageSiteForm
                  siteId={site.id}
                  maxRecommendedUsers={site.maxRecommendedUsers}
                  ttlProtection={site.ttlProtection}
                  disabled={Boolean(denied)}
                />
              ) : null}
            </article>
          ))
        )}
      </section>
    </div>
  );
}

export default function SitesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <SitesPanel />
    </Suspense>
  );
}
