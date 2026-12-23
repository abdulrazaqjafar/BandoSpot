import "server-only";

import { Role, SubscriptionStatus, type Organization } from "@prisma/client";

export type AccessState =
  | { allowed: true; kind: "trial"; daysLeft: number }
  | { allowed: true; kind: "subscription" }
  | { allowed: true; kind: "unlimited" }
  | { allowed: true; kind: "platform_admin" }
  | { allowed: false; kind: "trial_ended" | "subscription_inactive" };

const DAY_MS = 24 * 60 * 60 * 1000;

export function getAccessState(
  organization: Pick<
    Organization,
    "trialEndsAt" | "subscriptionStatus" | "subscriptionEndsAt" | "subscriptionUnlimited"
  >,
  now = new Date(),
): AccessState {
  if (organization.subscriptionUnlimited) {
    return { allowed: true, kind: "unlimited" };
  }

  if (organization.subscriptionStatus === SubscriptionStatus.ACTIVE) {
    if (
      !organization.subscriptionEndsAt ||
      organization.subscriptionEndsAt.getTime() > now.getTime()
    ) {
      return { allowed: true, kind: "subscription" };
    }
    return { allowed: false, kind: "subscription_inactive" };
  }

  if (
    organization.subscriptionStatus === SubscriptionStatus.TRIAL &&
    organization.trialEndsAt.getTime() > now.getTime()
  ) {
    const daysLeft = Math.max(
      1,
      Math.ceil((organization.trialEndsAt.getTime() - now.getTime()) / DAY_MS),
    );
    return { allowed: true, kind: "trial", daysLeft };
  }

  if (
    organization.subscriptionStatus === SubscriptionStatus.EXPIRED ||
    organization.subscriptionStatus === SubscriptionStatus.CANCELLED
  ) {
    return { allowed: false, kind: "subscription_inactive" };
  }

  return { allowed: false, kind: "trial_ended" };
}

export function accessDeniedMessage(state: AccessState, locale: "en" | "sw" = "en") {
  if (state.allowed) return null;
  const copy = locale === "sw"
    ? {
        trial: "Majaribio ya siku 7 yameisha. Jisajili ili uunde site na wahudumu.",
        inactive: "Usajili wa shirika hili haujaanzishwa.",
      }
    : {
        trial: "Your 7-day trial has ended. Subscribe to create sites and cashiers.",
        inactive: "This organization's subscription is not active.",
      };
  if (state.kind === "trial_ended") return copy.trial;
  return copy.inactive;
}

export function trialEndsAtFrom(start: Date) {
  return new Date(start.getTime() + 7 * DAY_MS);
}

export function isOwner(role: Role) {
  return role === Role.TENANT_OWNER;
}
