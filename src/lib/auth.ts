import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { readSession, SESSION_COOKIE, signSession } from "@/lib/session";
import { isPlatformAdminUser } from "@/lib/platform-admin-server";
import { getAccessState, isOwner, type AccessState } from "@/lib/access";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationId: string;
  assignedSiteId: string | null;
  organizationName: string;
  access: AccessState;
};

export async function createSession(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  const platformAdmin = user?.email ? await isPlatformAdminUser(user.email) : false;
  const token = await signSession(userId, user?.email, platformAdmin);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = await readSession(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { organization: true },
  });
  if (!user) return null;

  const platformAdmin = await isPlatformAdminUser(user.email);
  const access: AccessState = platformAdmin
    ? { allowed: true, kind: "platform_admin" }
    : getAccessState(user.organization);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId,
    assignedSiteId: user.assignedSiteId,
    organizationName: user.organization.name,
    access,
  };
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?session=expired");
  return user;
}

export async function requireOwner() {
  const user = await requireUser();
  if (!isOwner(user.role)) redirect("/dashboard/sites");
  return user;
}

export function canAccessSite(
  user: Pick<CurrentUser, "role" | "organizationId" | "assignedSiteId">,
  site: { id: string; organizationId: string },
) {
  if (site.organizationId !== user.organizationId) return false;
  if (user.role === Role.TENANT_OWNER) return true;
  return user.role === Role.SITE_CASHIER && user.assignedSiteId === site.id;
}