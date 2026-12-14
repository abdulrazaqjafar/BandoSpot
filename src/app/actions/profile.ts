"use server";

import { compare, hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { Role } from "@prisma/client";
import { accessDeniedMessage } from "@/lib/access";
import { requireOwner, requireUser } from "@/lib/auth";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { changePasswordSchema, fieldErrors, resetCashierPasswordSchema } from "@/lib/validators";

export type ProfileState = {
  message?: string;
  ok?: boolean;
  errors?: Record<string, string[] | undefined>;
};

export async function changeOwnPassword(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const locale = await getLocale();
  const copy = messages(locale).profile;
  if (user.role !== Role.TENANT_OWNER) return { message: copy.cashierBody };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const record = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!record || !(await compare(parsed.data.currentPassword, record.passwordHash))) {
    return { message: copy.wrong };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(parsed.data.newPassword, 12) },
  });
  revalidatePath("/dashboard/profile");
  return { ok: true, message: copy.saved };
}

export async function resetCashierPassword(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = messages(locale).profile;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const parsed = resetCashierPasswordSchema.safeParse({
    cashierId: formData.get("cashierId"),
    newPassword: formData.get("newPassword"),
  });
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };

  const cashier = await prisma.user.findFirst({
    where: {
      id: parsed.data.cashierId,
      organizationId: user.organizationId,
      role: Role.SITE_CASHIER,
    },
    select: { id: true },
  });
  if (!cashier) return { message: copy.cashierBody };

  await prisma.user.update({
    where: { id: cashier.id },
    data: { passwordHash: await hash(parsed.data.newPassword, 12) },
  });
  revalidatePath("/dashboard/cashiers");
  return { ok: true, message: copy.resetSaved };
}
