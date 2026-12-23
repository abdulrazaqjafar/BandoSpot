import "server-only";

import { redirect } from "next/navigation";
import { isPlatformAdmin } from "@/app/actions/admin";
import { isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";

/** Blocks platform super-admins from tenant hotspot dashboards (sites, billing, …). */
export async function guardTenantDashboard() {
  const user = await requireUser();
  if (await isPlatformAdmin(user.email)) {
    redirect("/dashboard/admin");
  }
  return user;
}

export async function guardTenantOwner() {
  const user = await guardTenantDashboard();
  if (!isOwner(user.role)) redirect("/dashboard/sites");
  return user;
}