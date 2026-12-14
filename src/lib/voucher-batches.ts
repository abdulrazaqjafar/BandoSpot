import "server-only";

import { Role, SoldVia } from "@prisma/client";
import type { CurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function listCashBatches(
  user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">,
) {
  const grouped = await prisma.voucher.groupBy({
    by: ["batchId", "packageId", "siteId", "cashierId"],
    where: {
      organizationId: user.organizationId,
      soldVia: SoldVia.CASH,
      ...(user.role === Role.SITE_CASHIER
        ? { siteId: user.assignedSiteId ?? "unassigned" }
        : {}),
    },
    _count: { _all: true },
    _max: { createdAt: true },
  });

  const sorted = [...grouped].sort(
    (left, right) =>
      (right._max.createdAt?.getTime() ?? 0) - (left._max.createdAt?.getTime() ?? 0),
  );

  if (sorted.length === 0) return [];

  const [packages, sites, cashiers] = await Promise.all([
    prisma.package.findMany({
      where: { id: { in: [...new Set(sorted.map((row) => row.packageId))] } },
      select: { id: true, name: true, priceTzs: true },
    }),
    prisma.site.findMany({
      where: { id: { in: [...new Set(sorted.map((row) => row.siteId))] } },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: {
        id: {
          in: [
            ...new Set(sorted.map((row) => row.cashierId).filter((id): id is string => Boolean(id))),
          ],
        },
      },
      select: { id: true, name: true },
    }),
  ]);

  const packageById = new Map(packages.map((item) => [item.id, item]));
  const siteById = new Map(sites.map((item) => [item.id, item]));
  const cashierById = new Map(cashiers.map((item) => [item.id, item]));

  return sorted.map((row) => ({
    batchId: row.batchId,
    count: row._count._all,
    createdAt: row._max.createdAt,
    packageName: packageById.get(row.packageId)?.name ?? "Package",
    priceTzs: packageById.get(row.packageId)?.priceTzs ?? 0,
    siteId: row.siteId,
    siteName: siteById.get(row.siteId)?.name ?? "Site",
    cashierName: row.cashierId ? (cashierById.get(row.cashierId)?.name ?? "Staff") : "Mobile money",
  }));
}
