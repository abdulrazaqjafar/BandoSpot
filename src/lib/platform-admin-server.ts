import "server-only";

import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isPlatformAdminEmail } from "@/lib/platform-admin";

const PLATFORM_ORG_NAME = "BandoSpot Platform";

/** Super admin: ADMIN_EMAIL in .env, or owner of the canonical platform org (VPS .env fallback). */
export async function isPlatformAdminUser(email: string | undefined | null): Promise<boolean> {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (isPlatformAdminEmail(normalized)) return true;

  const owner = await prisma.user.findFirst({
    where: {
      email: normalized,
      role: Role.TENANT_OWNER,
      organization: {
        name: PLATFORM_ORG_NAME,
        subscriptionUnlimited: true,
      },
    },
    select: { id: true },
  });
  return Boolean(owner);
}