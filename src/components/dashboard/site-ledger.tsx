import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canManageSiteSales, salesSiteFilter } from "@/lib/sales-scope";

async function SiteLedger({
  kind,
  searchParams,
}: {
  kind: "vouchers" | "sales";
  searchParams: Promise<{ site?: string }>;
}) {
  const user = await requireUser();
  const requestedId = (await searchParams).site;
  const sites = await prisma.site.findMany({
    where: salesSiteFilter(user),
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      location: true,
      nasIdentifier: true,
      organizationId: true,
    },
  });

  if (requestedId) {
    const requested = await prisma.site.findFirst({
      where: { id: requestedId, organizationId: user.organizationId },
      select: { id: true, name: true, organizationId: true },
    });
    if (!requested || !canManageSiteSales(user, requested)) {
      return (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">
          You can only view and manage {kind} for your assigned site.
        </p>
      );
    }
  }

  const visible = requestedId ? sites.filter((site) => site.id === requestedId) : sites;
  const cashier = user.role === "SITE_CASHIER";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f] capitalize">{kind}</h1>
        <p className="mt-1 text-sm text-[#243833]">
          {cashier
            ? `Your account can view and manage ${kind} only for the site assigned to you.`
            : `Owners can work ${kind} for every site in this organization. Cashiers cannot.`}
        </p>
      </div>
      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {cashier ? "No site is assigned to this cashier." : "Create a site before selling vouchers."}
        </p>
      ) : (
        visible.map((site) => (
          <article key={site.id} className="panel p-5">
            <h2 className="text-lg font-semibold text-[#10231f]">{site.name}</h2>
            <p className="text-sm text-[#243833]">
              {site.location} · {site.nasIdentifier}
            </p>
            <p className="mt-4 text-sm text-[#243833]">
              No {kind} yet for this site. Records here are limited to {site.nasIdentifier}.
            </p>
          </article>
        ))
      )}
    </div>
  );
}

export function SiteLedgerPage({
  kind,
  searchParams,
}: {
  kind: "vouchers" | "sales";
  searchParams: Promise<{ site?: string }>;
}) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SiteLedger kind={kind} searchParams={searchParams} />
    </Suspense>
  );
}
