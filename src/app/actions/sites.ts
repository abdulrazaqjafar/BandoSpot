"use server";

import { Prisma, SubscriptionStatus, Vendor } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { accessDeniedMessage } from "@/lib/access";
import { requireOwner } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { siteLimitFor, SAAS_PLANS } from "@/lib/plans";
import { createNasIdentifier, createRadiusSecret } from "@/lib/identifiers";
import { prisma } from "@/lib/prisma";
import {
  createSiteSchema,
  fieldErrors,
  updateSiteSchema,
} from "@/lib/validators";

export type SiteActionState = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
  created?: { nasIdentifier: string; radiusSecret: string };
};

export async function createSite(
  _state: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const parsed = createSiteSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location"),
    vendor: formData.get("vendor") || Vendor.MIKROTIK,
    routerModel: formData.get("routerModel"),
    maxRecommendedUsers: formData.get("maxRecommendedUsers"),
    ttlProtection: formData.get("ttlProtection") === "on",
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const organization = await prisma.organization.findUnique({
    where: { id: user.organizationId },
    select: {
      subscriptionStatus: true,
      subscriptionPlan: true,
      subscriptionUnlimited: true,
    },
  });
  const limit =
    organization?.subscriptionUnlimited
      ? null
      : organization?.subscriptionStatus === SubscriptionStatus.ACTIVE
        ? siteLimitFor(organization.subscriptionPlan)
        : null;
  if (limit !== null) {
    const siteCount = await prisma.site.count({ where: { organizationId: user.organizationId } });
    if (siteCount >= limit) {
      const planName = SAAS_PLANS.find((plan) => plan.id === organization?.subscriptionPlan)?.name ?? "This plan";
      return {
        message: copy.siteLimit(planName, limit),
      };
    }
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const nasIdentifier = createNasIdentifier();
    const radiusSecret = createRadiusSecret();
    try {
      await prisma.site.create({
        data: {
          ...parsed.data,
          vendor: Vendor.MIKROTIK,
          nasIdentifier,
          radiusSecret,
          organizationId: user.organizationId,
        },
      });
      revalidatePath("/dashboard/sites");
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/cashiers");
      return { created: { nasIdentifier, radiusSecret } };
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

  return { message: copy.siteIdFail };
}

export async function updateSite(
  _state: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const copy = ui(locale).actions;
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const rawName = String(formData.get("name") ?? "").trim();
  const rawLocation = String(formData.get("location") ?? "").trim();
  const rawLogo = String(formData.get("logoUrl") ?? "").trim();
  const logoUrl = rawLogo ? rawLogo : null;

  const parsed = updateSiteSchema.safeParse({
    siteId: formData.get("siteId"),
    maxRecommendedUsers: formData.get("maxRecommendedUsers"),
    ttlProtection: formData.get("ttlProtection") === "on",
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const site = await prisma.site.findFirst({
    where: { id: parsed.data.siteId, organizationId: user.organizationId },
  });
  if (!site) {
    return { message: copy.siteNotOrg };
  }

  await prisma.site.update({
    where: { id: site.id },
    data: {
      maxRecommendedUsers: parsed.data.maxRecommendedUsers,
      ttlProtection: parsed.data.ttlProtection,
    },
  });

  revalidatePath("/dashboard/sites");
  revalidatePath("/dashboard");
  revalidatePath(`/portal/${site.id}`);
  return { message: copy.siteUpdated };
}

export async function updateSiteWifiSsids(
  _state: SiteActionState,
  formData: FormData,
): Promise<SiteActionState> {
  const user = await requireOwner();
  const locale = await getLocale();
  const denied = accessDeniedMessage(user.access, locale);
  if (denied) return { message: denied };

  const siteId = String(formData.get("siteId") ?? "").trim();
  const wifiSsid24 = String(formData.get("wifiSsid24") ?? "").trim().slice(0, 32);
  const wifiSsid5 = String(formData.get("wifiSsid5") ?? "").trim().slice(0, 32);

  if (!wifiSsid24) {
    return {
      message: locale === "sw" ? "Weka angalau jina la Wi-Fi ya 2.4GHz." : "Enter at least a 2.4GHz Wi-Fi name.",
    };
  }

  const site = await prisma.site.findFirst({
    where: { id: siteId, organizationId: user.organizationId },
    select: { id: true },
  });
  if (!site) {
    return { message: locale === "sw" ? "Site haipatikani." : "Site not found." };
  }

  await prisma.site.update({
    where: { id: site.id },
    data: {
      wifiSsid24,
      wifiSsid5: wifiSsid5 || null,
    },
  });

  revalidatePath(`/dashboard/sites/${site.id}/setup`);
  revalidatePath("/dashboard/sites");
  return {
    message:
      locale === "sw"
        ? "Majina ya Wi-Fi (2.4GHz & 5GHz) yamehifadhiwa na kuingizwa kwenye script!"
        : "Wi-Fi names (2.4GHz & 5GHz) saved and updated in the script!",
  };
}