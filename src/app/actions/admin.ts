"use server";

import { revalidatePath } from "next/cache";
import { PayoutStatus, SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function isPlatformAdmin(email: string) {
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  return Boolean(adminEmail && email.trim().toLowerCase() === adminEmail);
}

export async function updatePayoutStatus(formData: FormData) {
  const user = await requireUser();
  if (!(await isPlatformAdmin(user.email))) {
    throw new Error("Unauthorized");
  }

  const payoutId = String(formData.get("payoutId") ?? "");
  const action = String(formData.get("action") ?? "");
  const reference = String(formData.get("reference") ?? "").trim() || null;

  if (!payoutId || (action !== "PAID" && action !== "REJECTED")) return;

  const nextStatus = action === "PAID" ? PayoutStatus.PAID : PayoutStatus.REJECTED;

  await prisma.$transaction(async (tx) => {
    const req = await tx.payoutRequest.findUnique({
      where: { id: payoutId },
      select: { organizationId: true, amountTzs: true },
    });
    if (!req) return;

    const claimed = await tx.payoutRequest.updateMany({
      where: { id: payoutId, status: PayoutStatus.PENDING },
      data: {
        status: nextStatus,
        ...(reference ? { reference } : {}),
      },
    });
    if (claimed.count !== 1) return;

    if (action === "REJECTED") {
      await tx.organization.update({
        where: { id: req.organizationId },
        data: { walletBalanceTzs: { increment: req.amountTzs } },
      });
    }
  });

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/wallet");
}

export async function updateOrganizationSubscription(formData: FormData) {
  const user = await requireUser();
  if (!(await isPlatformAdmin(user.email))) {
    throw new Error("Unauthorized");
  }

  const organizationId = String(formData.get("organizationId") ?? "").trim();
  const statusRaw = String(formData.get("subscriptionStatus") ?? "").trim();
  const planRaw = String(formData.get("subscriptionPlan") ?? "").trim();

  if (!organizationId) return;

  const validStatuses = new Set<string>(Object.values(SubscriptionStatus));
  const validPlans = new Set<string>(Object.values(SubscriptionPlan));

  const nextStatus = validStatuses.has(statusRaw)
    ? (statusRaw as SubscriptionStatus)
    : undefined;
  const nextPlan = planRaw === ""
    ? null
    : validPlans.has(planRaw)
      ? (planRaw as SubscriptionPlan)
      : undefined;

  const unlimited = formData.get("subscriptionUnlimited") === "on";

  const endsAt =
    unlimited
      ? null
      : nextStatus === SubscriptionStatus.ACTIVE
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        : undefined;

  await prisma.organization.update({
    where: { id: organizationId },
    data: {
      subscriptionUnlimited: unlimited,
      ...(nextStatus ? { subscriptionStatus: nextStatus } : {}),
      ...(nextPlan !== undefined ? { subscriptionPlan: nextPlan } : {}),
      ...(unlimited
        ? { subscriptionEndsAt: null, subscriptionStatus: SubscriptionStatus.ACTIVE }
        : endsAt
          ? { subscriptionEndsAt: endsAt }
          : {}),
    },
  });

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/billing");
  revalidatePath("/dashboard");
}
