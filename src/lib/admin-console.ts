import "server-only";

import {
  PaymentMode,
  PaymentPurpose,
  PaymentStatus,
  PayoutStatus,
  SubscriptionStatus,
  type Organization,
  type Payment,
  type PayoutRequest,
  type Site,
} from "@prisma/client";
import { ownerNetTzs } from "@/lib/platform-fee";
import { prisma } from "@/lib/prisma";

const ONLINE_MS = 5 * 60 * 1000;
const STUCK_PAYMENT_MS = 60 * 60 * 1000;

export function isSuspendedStatus(status: SubscriptionStatus) {
  return status === SubscriptionStatus.EXPIRED || status === SubscriptionStatus.CANCELLED;
}

export function subscriptionBucket(status: SubscriptionStatus): "active" | "trial" | "suspended" {
  if (status === SubscriptionStatus.ACTIVE) return "active";
  if (status === SubscriptionStatus.TRIAL) return "trial";
  return "suspended";
}

export function voucherNetTzs(payment: Pick<Payment, "amountTzs" | "netAmountTzs" | "paymentMode">) {
  if (payment.netAmountTzs != null) return payment.netAmountTzs;
  return ownerNetTzs(payment.amountTzs, payment.paymentMode);
}

export async function loadAdminConsoleData(platformOrgId: string) {
  const tenantFilter = { id: { not: platformOrgId } };
  const tenantOrgFilter = { organizationId: { not: platformOrgId } };

  const [
    organizations,
    siteCount,
    onlineDeviceCount,
    platformVoucherPayments,
    customVoucherGrossAgg,
    paidPlatformPayoutsAgg,
    pendingPayoutsAgg,
    pendingPayouts,
    sites,
    stuckPayments,
    recentPayoutHistory,
    saasRevenueAgg,
    platformFeePayments,
  ] = await Promise.all([
    prisma.organization.findMany({
      where: tenantFilter,
      orderBy: { walletBalanceTzs: "desc" },
      select: {
        id: true,
        name: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionUnlimited: true,
        subscriptionEndsAt: true,
        trialEndsAt: true,
        walletBalanceTzs: true,
        paymentMode: true,
        payoutMethod: true,
        payoutPhone: true,
        updatedAt: true,
        _count: { select: { sites: true, vouchers: true, deviceSessions: true } },
        sites: {
          select: {
            id: true,
            name: true,
            nasIdentifier: true,
            location: true,
            updatedAt: true,
            deviceSessions: {
              select: { isOnline: true, lastSeenAt: true },
              orderBy: { lastSeenAt: "desc" },
              take: 1,
            },
            _count: {
              select: {
                deviceSessions: { where: { isOnline: true } },
              },
            },
          },
          orderBy: { name: "asc" },
        },
      },
    }),
    prisma.site.count({ where: tenantOrgFilter }),
    prisma.deviceSession.count({
      where: { ...tenantOrgFilter, isOnline: true },
    }),
    prisma.payment.findMany({
      where: {
        status: PaymentStatus.COMPLETED,
        purpose: PaymentPurpose.VOUCHER_PURCHASE,
        paymentMode: PaymentMode.PLATFORM,
        ...tenantOrgFilter,
      },
      select: { amountTzs: true, netAmountTzs: true, paymentMode: true },
    }),
    prisma.payment.aggregate({
      where: {
        status: PaymentStatus.COMPLETED,
        purpose: PaymentPurpose.VOUCHER_PURCHASE,
        paymentMode: PaymentMode.CUSTOM_SNIPPE,
        ...tenantOrgFilter,
      },
      _sum: { amountTzs: true },
      _count: true,
    }),
    prisma.payoutRequest.aggregate({
      where: {
        status: PayoutStatus.PAID,
        organization: { paymentMode: PaymentMode.PLATFORM, id: { not: platformOrgId } },
      },
      _sum: { amountTzs: true },
    }),
    prisma.payoutRequest.aggregate({
      where: { status: PayoutStatus.PENDING, ...tenantOrgFilter },
      _sum: { amountTzs: true },
      _count: true,
    }),
    prisma.payoutRequest.findMany({
      where: { status: PayoutStatus.PENDING, ...tenantOrgFilter },
      orderBy: { createdAt: "asc" },
      include: { organization: { select: { name: true, paymentMode: true } } },
    }),
    prisma.site.findMany({
      where: tenantOrgFilter,
      take: 40,
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        name: true,
        nasIdentifier: true,
        organization: { select: { name: true } },
        deviceSessions: {
          select: { lastSeenAt: true, isOnline: true },
          orderBy: { lastSeenAt: "desc" },
          take: 1,
        },
        _count: { select: { deviceSessions: { where: { isOnline: true } } } },
      },
    }),
    prisma.payment.findMany({
      where: {
        ...tenantOrgFilter,
        OR: [
          { status: PaymentStatus.FAILED },
          {
            status: PaymentStatus.PENDING,
            createdAt: { lt: new Date(Date.now() - STUCK_PAYMENT_MS) },
          },
        ],
      },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        organization: { select: { name: true } },
        site: { select: { name: true } },
      },
    }),
    prisma.payoutRequest.findMany({
      where: {
        status: { in: [PayoutStatus.PAID, PayoutStatus.REJECTED] },
        ...tenantOrgFilter,
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: { organization: { select: { name: true } } },
    }),
    prisma.payment.aggregate({
      where: {
        status: PaymentStatus.COMPLETED,
        purpose: PaymentPurpose.SAAS_SUBSCRIPTION,
        ...tenantOrgFilter,
      },
      _sum: { amountTzs: true },
    }),
    prisma.payment.count({
      where: {
        status: PaymentStatus.COMPLETED,
        purpose: PaymentPurpose.VOUCHER_PURCHASE,
        paymentMode: PaymentMode.PLATFORM,
        ...tenantOrgFilter,
      },
    }),
  ]);

  const orgCounts = { active: 0, trial: 0, suspended: 0 };
  for (const org of organizations) {
    orgCounts[subscriptionBucket(org.subscriptionStatus)] += 1;
  }

  const platformVoucherNetTzs = platformVoucherPayments.reduce((s, p) => s + voucherNetTzs(p), 0);
  const paidPlatformPayoutsTzs = paidPlatformPayoutsAgg._sum.amountTzs ?? 0;
  const platformWalletLiabilityTzs = Math.max(0, platformVoucherNetTzs - paidPlatformPayoutsTzs);

  const now = Date.now();

  return {
    orgCounts,
    totalOrganizations: organizations.length,
    siteCount,
    onlineDeviceCount,
    platformWalletLiabilityTzs,
    platformVoucherNetTzs,
    paidPlatformPayoutsTzs,
    customSnippeGrossTzs: customVoucherGrossAgg._sum.amountTzs ?? 0,
    customSnippeCount: customVoucherGrossAgg._count,
    pendingPayoutCount: pendingPayoutsAgg._count,
    pendingPayoutTzs: pendingPayoutsAgg._sum.amountTzs ?? 0,
    saasPlanRevenueTzs: saasRevenueAgg._sum.amountTzs ?? 0,
    platformVoucherPaymentCount: platformFeePayments,
    pendingPayouts: pendingPayouts.map((p) => serializePayout(p)),
    organizations: organizations.map((o) => serializeOrg(o)),
    siteHealth: sites.map((s) => serializeSiteHealth(s, now)),
    stuckPayments: stuckPayments.map(serializeStuckPayment),
    auditEntries: buildAuditFeed(recentPayoutHistory, organizations),
  };
}

function serializePayout(
  p: PayoutRequest & { organization: { name: string; paymentMode: PaymentMode } },
) {
  return {
    id: p.id,
    organizationName: p.organization.name,
    paymentMode: p.organization.paymentMode,
    amountTzs: p.amountTzs,
    payoutMethod: p.payoutMethod,
    payoutPhone: p.payoutPhone,
    status: p.status,
    createdAt: p.createdAt.toISOString(),
    reference: p.reference,
  };
}

function serializeOrg(
  o: Pick<
    Organization,
    | "id"
    | "name"
    | "subscriptionPlan"
    | "subscriptionStatus"
    | "subscriptionUnlimited"
    | "subscriptionEndsAt"
    | "trialEndsAt"
    | "walletBalanceTzs"
    | "paymentMode"
    | "payoutMethod"
    | "payoutPhone"
    | "updatedAt"
  > & {
    _count: { sites: number; vouchers: number; deviceSessions: number };
    sites: Array<
      Pick<Site, "id" | "name" | "nasIdentifier" | "location" | "updatedAt"> & {
        deviceSessions: { isOnline: boolean; lastSeenAt: Date }[];
        _count: { deviceSessions: number };
      }
    >;
  },
) {
  return {
    id: o.id,
    name: o.name,
    subscriptionPlan: o.subscriptionPlan ? String(o.subscriptionPlan) : null,
    subscriptionStatus: String(o.subscriptionStatus),
    subscriptionUnlimited: o.subscriptionUnlimited,
    subscriptionEndsAt: o.subscriptionEndsAt?.toISOString() ?? null,
    trialEndsAt: o.trialEndsAt.toISOString(),
    walletBalanceTzs: o.walletBalanceTzs,
    paymentMode: o.paymentMode,
    payoutMethod: o.payoutMethod,
    payoutPhone: o.payoutPhone,
    sitesCount: o._count.sites,
    vouchersCount: o._count.vouchers,
    sessionsCount: o._count.deviceSessions,
    updatedAt: o.updatedAt.toISOString(),
    sites: o.sites.map((s) => ({
      id: s.id,
      name: s.name,
      nasIdentifier: s.nasIdentifier,
      location: s.location,
      onlineDevices: s._count.deviceSessions,
      lastSeenAt: s.deviceSessions[0]?.lastSeenAt.toISOString() ?? null,
    })),
  };
}

function serializeSiteHealth(
  s: {
    id: string;
    name: string;
    nasIdentifier: string;
    organization: { name: string };
    deviceSessions: { lastSeenAt: Date; isOnline: boolean }[];
    _count: { deviceSessions: number };
  },
  now: number,
) {
  const last = s.deviceSessions[0];
  const lastSeenAt = last?.lastSeenAt ?? null;
  const recentlyActive =
    lastSeenAt != null && now - lastSeenAt.getTime() < ONLINE_MS && last?.isOnline;
  return {
    id: s.id,
    siteName: s.name,
    organizationName: s.organization.name,
    nasIdentifier: s.nasIdentifier,
    onlineDevices: s._count.deviceSessions,
    lastSeenAt: lastSeenAt?.toISOString() ?? null,
    status: recentlyActive ? ("online" as const) : lastSeenAt ? ("idle" as const) : ("unknown" as const),
  };
}

function serializeStuckPayment(
  p: Payment & {
    organization: { name: string };
    site: { name: string } | null;
  },
) {
  return {
    id: p.id,
    organizationName: p.organization.name,
    siteName: p.site?.name ?? "—",
    purpose: p.purpose,
    paymentMode: p.paymentMode,
    amountTzs: p.amountTzs,
    status: p.status,
    phone: p.phone,
    snippeReference: p.snippeReference,
    createdAt: p.createdAt.toISOString(),
  };
}

export type AuditEntry = {
  id: string;
  kind: "payout" | "org_touch";
  title: string;
  detail: string;
  at: string;
};

function buildAuditFeed(
  payouts: (PayoutRequest & { organization: { name: string } })[],
  orgs: { id: string; name: string; updatedAt: Date; subscriptionStatus: SubscriptionStatus }[],
): AuditEntry[] {
  const fromPayouts: AuditEntry[] = payouts.map((p) => ({
    id: `payout-${p.id}`,
    kind: "payout",
    title:
      p.status === PayoutStatus.PAID
        ? `Payout marked paid — ${p.organization.name}`
        : `Payout rejected & refunded — ${p.organization.name}`,
    detail: `TZS ${p.amountTzs.toLocaleString()}${p.reference ? ` · ref ${p.reference}` : ""}`,
    at: p.updatedAt.toISOString(),
  }));

  const fromOrgs: AuditEntry[] = orgs
    .filter((o) => Date.now() - o.updatedAt.getTime() < 7 * 24 * 60 * 60 * 1000)
    .slice(0, 8)
    .map((o) => ({
      id: `org-${o.id}-${o.updatedAt.getTime()}`,
      kind: "org_touch",
      title: `Organization record updated — ${o.name}`,
      detail: `Status ${o.subscriptionStatus} (timestamp only — full audit log not enabled)`,
      at: o.updatedAt.toISOString(),
    }));

  return [...fromPayouts, ...fromOrgs]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 24);
}

export type AdminConsoleData = Awaited<ReturnType<typeof loadAdminConsoleData>>;