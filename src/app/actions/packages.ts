"use server";

import { revalidatePath } from "next/cache";
import { accessDeniedMessage } from "@/lib/access";
import { requireOwner } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { PACKAGE_PRESETS } from "@/lib/packages";
import { prisma } from "@/lib/prisma";
import {
  createPackageSchema,
  deletePackageSchema,
  fieldErrors,
  type FieldErrors,
} from "@/lib/validators";

export type PackageActionState = {
  message?: string;
  ok?: boolean;
  errors?: FieldErrors;
};

function refreshPackages() {
  revalidatePath("/dashboard/packages");
  revalidatePath("/dashboard/vouchers");
}

export async function createPackage(
  _state: PackageActionState,
  formData: FormData,
): Promise<PackageActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const preset = PACKAGE_PRESETS.find((item) => item.id === String(formData.get("preset") ?? ""));
  const parsed = createPackageSchema.safeParse(
    preset
      ? {
          siteId: formData.get("siteId"),
          name: preset.name,
          priceTzs: preset.priceTzs,
          durationMins: preset.durationMins,
          uploadSpeed: preset.uploadSpeed,
          downloadSpeed: preset.downloadSpeed,
          maxDevices: preset.maxDevices,
        }
      : {
          siteId: formData.get("siteId"),
          name: formData.get("name"),
          priceTzs: formData.get("priceTzs"),
          durationMins: formData.get("durationMins"),
          uploadSpeed: formData.get("uploadSpeed"),
          downloadSpeed: formData.get("downloadSpeed"),
          maxDevices: formData.get("maxDevices"),
        },
  );

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const site = await prisma.site.findFirst({
    where: { id: parsed.data.siteId, organizationId: user.organizationId },
    select: { id: true, name: true },
  });
  if (!site) {
    return { errors: { siteId: ["Choose one of your sites."] } };
  }

  await prisma.package.create({
    data: {
      name: parsed.data.name,
      priceTzs: parsed.data.priceTzs,
      durationMins: parsed.data.durationMins,
      uploadSpeed: parsed.data.uploadSpeed,
      downloadSpeed: parsed.data.downloadSpeed,
      maxDevices: parsed.data.maxDevices,
      siteId: site.id,
      organizationId: user.organizationId,
    },
  });

  refreshPackages();
  return { ok: true, message: copy.packageAdded(parsed.data.name, site.name) };
}

export async function deletePackage(
  _state: PackageActionState,
  formData: FormData,
): Promise<PackageActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const parsed = deletePackageSchema.safeParse({
    packageId: formData.get("packageId"),
  });
  if (!parsed.success) {
    return { message: copy.packageDeleteFail };
  }

  const internetPackage = await prisma.package.findFirst({
    where: { id: parsed.data.packageId, organizationId: user.organizationId },
    include: { _count: { select: { vouchers: true } } },
  });
  if (!internetPackage) {
    return { message: copy.packageNotOrg };
  }
  if (internetPackage._count.vouchers > 0) {
    return { message: copy.packageKept };
  }

  await prisma.package.delete({ where: { id: internetPackage.id } });
  refreshPackages();
  return { ok: true, message: copy.packageDeleted(internetPackage.name) };
}


export async function updatePackage(formData: FormData): Promise<void> {
  const user = await requireOwner();
  const locale = await getLocale();
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return;

  const packageId = String(formData.get("packageId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const priceTzs = Number(formData.get("priceTzs") ?? 0);
  const durationMins = Number(formData.get("durationMins") ?? 0);
  const uploadSpeed = String(formData.get("uploadSpeed") ?? "").trim();
  const downloadSpeed = String(formData.get("downloadSpeed") ?? "").trim();

  if (!packageId || name.length < 2 || !Number.isFinite(priceTzs) || priceTzs < 0 || !Number.isFinite(durationMins) || durationMins < 1) {
    return;
  }

  const existing = await prisma.package.findFirst({
    where: { id: packageId, organizationId: user.organizationId },
    select: { id: true },
  });
  if (!existing) return;

  await prisma.package.update({
    where: { id: existing.id },
    data: {
      name,
      priceTzs: Math.round(priceTzs),
      durationMins: Math.round(durationMins),
      ...(uploadSpeed ? { uploadSpeed } : {}),
      ...(downloadSpeed ? { downloadSpeed } : {}),
    },
  });

  refreshPackages();
}
