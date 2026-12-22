"use server";

import { Prisma, Role } from "@prisma/client";
import { hash } from "bcryptjs";
import { revalidatePath } from "next/cache";
import { accessDeniedMessage } from "@/lib/access";
import { requireOwner } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";
import { createCashierSchema, fieldErrors, removeCashierSchema } from "@/lib/validators";

export type CashierActionState = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

export async function createCashier(
  _state: CashierActionState,
  formData: FormData,
): Promise<CashierActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const parsed = createCashierSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    assignedSiteId: formData.get("assignedSiteId"),
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const site = await prisma.site.findFirst({
    where: {
      id: parsed.data.assignedSiteId,
      organizationId: user.organizationId,
    },
  });

  if (!site) {
    return { errors: { assignedSiteId: ["Choose one of your sites."] } };
  }

  const email = parsed.data.email.toLowerCase();
  const passwordHash = await hash(parsed.data.password, 12);

  try {
    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: Role.SITE_CASHIER,
        organizationId: user.organizationId,
        assignedSiteId: site.id,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return { errors: { email: ["An account with this email already exists."] } };
    }
    throw error;
  }

  revalidatePath("/dashboard/cashiers");
  return { message: copy.cashierReady(parsed.data.name, site.name) };
}

export async function removeCashier(
  _state: CashierActionState,
  formData: FormData,
): Promise<CashierActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const parsed = removeCashierSchema.safeParse({
    cashierId: formData.get("cashierId"),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const cashier = await prisma.user.findFirst({
    where: {
      id: parsed.data.cashierId,
      organizationId: user.organizationId,
      role: Role.SITE_CASHIER,
    },
    select: { id: true, name: true },
  });
  if (!cashier) {
    return { message: copy.cashierRemoveFail };
  }

  await prisma.$transaction([
    prisma.voucher.updateMany({
      where: { cashierId: cashier.id },
      data: { cashierId: null },
    }),
    prisma.user.delete({ where: { id: cashier.id } }),
  ]);

  revalidatePath("/dashboard/cashiers");
  return { message: copy.cashierRemoved(cashier.name) };
}
