import type { SubscriptionPlan, SubscriptionStatus } from "@prisma/client";
import type { Locale } from "@/lib/i18n";
import { ui } from "@/lib/ui-copy";

export const SAAS_PLANS = [
  {
    id: "NGORONGORO",
    name: "Ngorongoro",
    siteLimit: 1,
    priceTzs: 15_000,
    summary: "1 site",
    popular: false,
    features: ["1 hotspot site", "Cash vouchers + portal", "MikroTik script"],
  },
  {
    id: "SERENGETI",
    name: "Serengeti",
    siteLimit: 3,
    priceTzs: 25_000,
    summary: "3 sites",
    popular: true,
    features: ["Up to 3 sites", "Analytics dashboard", "Bulk voucher printing"],
  },
  {
    id: "MIKUMI",
    name: "Mikumi",
    siteLimit: 7,
    priceTzs: 35_000,
    summary: "7 sites",
    popular: false,
    features: ["Up to 7 sites", "Multi-site analytics", "RADIUS PoD disconnect"],
  },
  {
    id: "KILIMANJARO",
    name: "Kilimanjaro",
    siteLimit: 15,
    priceTzs: 50_000,
    summary: "15 sites",
    popular: false,
    features: ["Up to 15 sites", "All Serengeti + Mikumi features", "Dedicated success check-ins"],
  },
] as const;

export type PlanId = (typeof SAAS_PLANS)[number]["id"];

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

export function planById(id: string) {
  return SAAS_PLANS.find((plan) => plan.id === id) ?? null;
}

export function siteLimitFor(
  plan: SubscriptionPlan | null,
  options?: { unlimited?: boolean },
) {
  if (options?.unlimited) return null;
  return SAAS_PLANS.find((item) => item.id === plan)?.siteLimit ?? null;
}

export type BillingView =
  | { kind: "UNLIMITED" }
  | { kind: "TRIAL"; days: number; hours: number; minutes: number; endsAt: Date }
  | { kind: "ACTIVE"; endsAt: Date | null; plan: SubscriptionPlan | null }
  | { kind: "EXPIRED" };

export function billingView(
  organization: {
    subscriptionStatus: SubscriptionStatus;
    subscriptionPlan: SubscriptionPlan | null;
    subscriptionUnlimited: boolean;
    trialEndsAt: Date;
    subscriptionEndsAt: Date | null;
  },
  now = new Date(),
): BillingView {
  if (organization.subscriptionUnlimited) {
    return { kind: "UNLIMITED" };
  }

  if (organization.subscriptionStatus === "ACTIVE") {
    if (!organization.subscriptionEndsAt || organization.subscriptionEndsAt.getTime() > now.getTime()) {
      return {
        kind: "ACTIVE",
        endsAt: organization.subscriptionEndsAt,
        plan: organization.subscriptionPlan,
      };
    }
    return { kind: "EXPIRED" };
  }

  if (organization.subscriptionStatus === "TRIAL" && organization.trialEndsAt.getTime() > now.getTime()) {
    const ms = organization.trialEndsAt.getTime() - now.getTime();
    return {
      kind: "TRIAL",
      days: Math.floor(ms / DAY_MS),
      hours: Math.floor((ms % DAY_MS) / HOUR_MS),
      minutes: Math.floor((ms % HOUR_MS) / 60_000),
      endsAt: organization.trialEndsAt,
    };
  }

  return { kind: "EXPIRED" };
}

export function formatTrialRemaining(
  view: Extract<BillingView, { kind: "TRIAL" }>,
  locale: Locale = "en",
) {
  const copy = ui(locale).actions;
  if (view.days === 0 && view.hours === 0) return copy.minuteLeft(Math.max(1, view.minutes));
  return copy.dayHourLeft(view.days, view.hours);
}

export function formatPlanPrice(amount: number, locale: Locale = "en") {
  const price = `TSh ${new Intl.NumberFormat("en-US").format(amount)}`;
  return locale === "sw" ? `${price} / mwezi` : `${price} / month`;
}
