"use server";

import { Prisma, SoldVia } from "@prisma/client";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { accessDeniedMessage } from "@/lib/access";
import { canAccessSite, requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { createVoucherCodes } from "@/lib/identifiers";
import { prisma } from "@/lib/prisma";
import { fieldErrors, generateVouchersSchema, type FieldErrors } from "@/lib/validators";

export type VoucherActionState = {
  message?: string;
  errors?: FieldErrors;
};

export async function generateVouchers(
  _state: VoucherActionState,
  formData: FormData,
): Promise<VoucherActionState> {
  const user = await requireUser();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const parsed = generateVouchersSchema.safeParse({
    packageId: formData.get("packageId"),
    quantity: formData.get("quantity"),
  });
  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const internetPackage = await prisma.package.findFirst({
    where: { id: parsed.data.packageId, organizationId: user.organizationId },
    include: { site: { select: { id: true, organizationId: true } } },
  });
  if (!internetPackage || !canAccessSite(user, internetPackage.site)) {
    return { message: copy.choosePackage };
  }

  const batchId = randomUUID();
  let created = false;

  for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
    const codes = createVoucherCodes(parsed.data.quantity);
    try {
      await prisma.voucher.createMany({
        data: codes.map((code) => ({
          code,
          soldVia: SoldVia.CASH,
          batchId,
          cashierId: user.id,
          packageId: internetPackage.id,
          siteId: internetPackage.siteId,
          organizationId: user.organizationId,
        })),
      });
      created = true;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        attempt < 4
      ) {
        continue;
      }
      throw error;
    }
  }

  if (!created) {
    return { message: copy.voucherCodes };
  }

  revalidatePath("/dashboard/vouchers");
  revalidatePath("/dashboard/vouchers/print");
  redirect(`/dashboard/vouchers/print?batch=${batchId}`);
}
