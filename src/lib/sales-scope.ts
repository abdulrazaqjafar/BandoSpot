import "server-only";

import { Role } from "@prisma/client";
import type { CurrentUser } from "@/lib/auth";

export function salesSiteFilter(
  user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">,
) {
  if (user.role === Role.SITE_CASHIER) {
    return {
      id: user.assignedSiteId ?? "unassigned",
      organizationId: user.organizationId,
    };
  }

  return { organizationId: user.organizationId };
}

export function canManageSiteSales(
  user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">,
  site: { id: string; organizationId: string },
) {
  if (site.organizationId !== user.organizationId) return false;
  if (user.role === Role.TENANT_OWNER) return true;
  return user.role === Role.SITE_CASHIER && user.assignedSiteId === site.id;
}
