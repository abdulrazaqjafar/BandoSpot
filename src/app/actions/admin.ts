"use server";

import { revalidatePath } from "next/cache";
import { PayoutStatus } from "@prisma/client";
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

  await prisma.$transaction(async (tx) => {
    const req = await tx.payoutRequest.findUnique({ where: { id: payoutId } });
    if (!req || req.status !== PayoutStatus.PENDING) return;

    await tx.payoutRequest.update({
      where: { id: payoutId },
      data: {
        status: action === "PAID" ? PayoutStatus.PAID : PayoutStatus.REJECTED,
        ...(reference ? { reference } : {}),
      },
    });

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
