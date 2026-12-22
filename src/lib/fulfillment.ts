import "server-only";

import { randomBytes } from "node:crypto";
import {
  PaymentMode,
  PaymentPurpose,
  PaymentStatus,
  Prisma,
  SoldVia,
  SubscriptionPlan,
  SubscriptionStatus,
  VoucherStatus,
} from "@prisma/client";
import { getAccessState } from "@/lib/access";
import { decryptSecret } from "@/lib/crypto";
import { buildHotspotLogin, safeLinkLogin, type HotspotLogin } from "@/lib/hotspot-login";
import { createVoucherCode } from "@/lib/identifiers";
import { prisma } from "@/lib/prisma";
import {
  createMobileMoneyPush,
  getMobileMoneyPayment,
  normalizeTzPhone,
  SnippeError,
  snippeWebhookUrl,
  type SnippeWebhookEvent,
  webhookAmountTzs,
} from "@/lib/snippe";

import { ownerNetTzs, platformFeeTzs as computePlatformFeeTzs } from "@/lib/platform-fee";

const DAY_MS = 24 * 60 * 60 * 1000;
const VOUCHER_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

export type PortalContext = {
  macAddress: string;
  ipAddress: string;
  deviceModel: string;
  osName: string;
  linkLogin: string | null;
  chapId: string | null;
  chapChallenge: string | null;
};

type SessionWriter = Prisma.TransactionClient | typeof prisma;

function clean(value: string | null | undefined, max: number) {
  const trimmed = value?.trim() ?? "";
  if (!trimmed || trimmed.length > max) return null;
  return trimmed;
}

export function readPortalContext(input: {
  mac?: unknown;
  ip?: unknown;
  linkLogin?: unknown;
  chapId?: unknown;
  chapChallenge?: unknown;
  deviceModel: string;
  osName: string;
}): PortalContext | { error: string } {
  const rawMac = clean(typeof input.mac === "string" ? input.mac : "", 32);
  const macAddress = rawMac ? rawMac.toUpperCase().replaceAll("-", ":") : null;
  if (!macAddress) return { error: "Router haijatuma anwani ya kifaa." };
  return {
    macAddress,
    ipAddress: clean(typeof input.ip === "string" ? input.ip : "", 64) ?? "0.0.0.0",
    deviceModel: input.deviceModel,
    osName: input.osName,
    linkLogin: safeLinkLogin(typeof input.linkLogin === "string" ? input.linkLogin : null),
    chapId: clean(typeof input.chapId === "string" ? input.chapId : "", 64),
    chapChallenge: clean(typeof input.chapChallenge === "string" ? input.chapChallenge : "", 256),
  };
}

async function saveSession(db: SessionWriter, input: PortalContext & { siteId: string; organizationId: string; voucherId: string }) {
  const now = new Date();
  await db.deviceSession.upsert({
    where: { siteId_macAddress: { siteId: input.siteId, macAddress: input.macAddress } },
    create: {
      macAddress: input.macAddress,
      ipAddress: input.ipAddress,
      deviceModel: input.deviceModel,
      osName: input.osName,
      voucherId: input.voucherId,
      siteId: input.siteId,
      organizationId: input.organizationId,
      isOnline: true,
      lastSeenAt: now,
    },
    update: {
      ipAddress: input.ipAddress,
      deviceModel: input.deviceModel,
      osName: input.osName,
      voucherId: input.voucherId,
      isOnline: true,
      lastSeenAt: now,
    },
  });
}

function loginFor(code: string, context: Pick<PortalContext, "linkLogin" | "chapId" | "chapChallenge">) {
  return buildHotspotLogin({
    code,
    linkLogin: context.linkLogin,
    chapId: context.chapId,
    chapChallenge: context.chapChallenge,
  });
}

const offlineError = "This site is offline until the subscription is paid." as const;

async function siteIsOpen(siteId: string) {
  const site = await prisma.site.findUnique({
    where: { id: siteId },
    select: {
      organization: {
        select: {
          subscriptionStatus: true,
          subscriptionUnlimited: true,
          trialEndsAt: true,
          subscriptionEndsAt: true,
        },
      },
    },
  });
  return Boolean(site && getAccessState(site.organization).allowed);
}

export async function redeemCashVoucher(siteId: string, code: string, context: PortalContext) {
  if (!(await siteIsOpen(siteId))) return { error: offlineError };
  const normalized = code.trim().toUpperCase();
  if (!VOUCHER_CODE.test(normalized)) {
    return { error: "Weka namba ya vocha yenye herufi 6." as const };
  }

  const voucher = await prisma.voucher.findFirst({
    where: { code: normalized, siteId, status: { in: [VoucherStatus.UNUSED, VoucherStatus.ACTIVE] } },
    include: { package: true },
  });
  if (!voucher) return { error: "Vocha hii haipatikani kwenye site hii." as const };

  const now = new Date();
  if (voucher.expiresAt && voucher.expiresAt.getTime() <= now.getTime()) {
    await prisma.voucher.update({ where: { id: voucher.id }, data: { status: VoucherStatus.EXPIRED } });
    return { error: "Muda wa vocha umeisha." as const };
  }

  const sameDevice = await prisma.deviceSession.findUnique({
    where: { siteId_macAddress: { siteId, macAddress: context.macAddress } },
    select: { voucherId: true },
  });
  if (sameDevice?.voucherId !== voucher.id) {
    const devices = await prisma.deviceSession.count({ where: { voucherId: voucher.id } });
    if (voucher.status === VoucherStatus.ACTIVE && devices >= voucher.package.maxDevices) {
      return { error: "Vocha hii imefikia idadi ya vifaa." as const };
    }
  }

  const expiresAt = voucher.expiresAt ?? new Date(now.getTime() + voucher.package.durationMins * 60_000);
  await prisma.$transaction(async (tx) => {
    await tx.voucher.update({
      where: { id: voucher.id },
      data: {
        status: VoucherStatus.ACTIVE,
        activatedAt: voucher.activatedAt ?? now,
        expiresAt,
      },
    });
    await saveSession(tx, {
      ...context,
      siteId,
      organizationId: voucher.organizationId,
      voucherId: voucher.id,
    });
  });

  return {
    login: loginFor(voucher.code, context),
    code: voucher.code,
  };
}

async function freshVoucherCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = createVoucherCode();
    const existing = await prisma.voucher.findUnique({ where: { code }, select: { id: true } });
    if (!existing) return code;
  }
  throw new SnippeError("Could not allocate a voucher code.", 500);
}

export async function startVoucherPurchase(input: {
  siteId: string;
  packageId: string;
  phone: string;
  context: PortalContext;
}) {
  const phone = normalizeTzPhone(input.phone);
  if (!phone) return { error: "Weka namba ya Tanzania inayoanza na 07 au 06." as const };

  const internetPackage = await prisma.package.findFirst({
    where: { id: input.packageId, siteId: input.siteId },
    include: {
      site: {
        select: {
          id: true,
          name: true,
          organizationId: true,
          organization: {
            select: {
              paymentMode: true,
              customSnippeApiKey: true,
            },
          },
        },
      },
    },
  });
  if (!internetPackage) return { error: "Kifurushi hiki hakipo kwenye site hii." as const };
  if (!(await siteIsOpen(internetPackage.siteId))) return { error: offlineError };
  if (internetPackage.priceTzs < 500) {
    return { error: "Malipo ya simu yanaanza TZS 500." as const };
  }

  const org = internetPackage.site.organization;
  const isCustomSnippe = org.paymentMode === PaymentMode.CUSTOM_SNIPPE;
  const customApiKey = isCustomSnippe ? decryptSecret(org.customSnippeApiKey) : null;
  if (isCustomSnippe && !customApiKey) {
    return { error: "Mmiliki wa Wi-Fi hii bado hajakamilisha mipangilio ya malipo ya Snippe." as const };
  }

  const code = await freshVoucherCode();
  const idempotencyKey = `v${randomBytes(10).toString("hex")}`.slice(0, 30);
  const clientToken = randomBytes(16).toString("hex");
  const voucher = await prisma.voucher.create({
    data: {
      code,
      soldVia: SoldVia.SNIPPE,
      status: VoucherStatus.PENDING,
      packageId: internetPackage.id,
      siteId: internetPackage.siteId,
      organizationId: internetPackage.site.organizationId,
      phone,
    },
  });

  let paymentId = "";
  try {
    const payment = await prisma.payment.create({
      data: {
        purpose: PaymentPurpose.VOUCHER_PURCHASE,
        paymentMode: isCustomSnippe ? PaymentMode.CUSTOM_SNIPPE : PaymentMode.PLATFORM,
        amountTzs: internetPackage.priceTzs,
        phone,
        clientToken,
        idempotencyKey,
        organizationId: internetPackage.site.organizationId,
        siteId: internetPackage.siteId,
        packageId: internetPackage.id,
        voucherId: voucher.id,
        macAddress: input.context.macAddress,
        ipAddress: input.context.ipAddress,
        deviceModel: input.context.deviceModel,
        osName: input.context.osName,
        linkLogin: input.context.linkLogin,
        chapId: input.context.chapId,
        chapChallenge: input.context.chapChallenge,
      },
    });
    paymentId = payment.id;
    const remote = await createMobileMoneyPush({
      purpose: "VOUCHER_PURCHASE",
      amountTzs: internetPackage.priceTzs,
      phone,
      idempotencyKey,
      webhookUrl: snippeWebhookUrl(isCustomSnippe ? internetPackage.site.organizationId : undefined),
      apiKeyOverride: customApiKey,
      customer: {
        firstname: "Mteja",
        lastname: internetPackage.site.name.slice(0, 40) || "BandoSpot",
        email: `guest.${paymentId}@bandospot.net`,
      },
      metadata: {
        paymentId,
        organizationId: internetPackage.site.organizationId,
        siteId: internetPackage.siteId,
        packageId: internetPackage.id,
      },
    });
    await prisma.payment.update({
      where: { id: paymentId },
      data: { snippeReference: remote.reference },
    });
    const remoteStatus = remote.status.toLowerCase();
    if (remoteStatus === "completed" || remoteStatus === "paid") {
      await fulfillSnippeReference(remote.reference, remote.amountTzs, null);
    }
    return { paymentId, clientToken };
  } catch (error) {
    if (paymentId) {
      const current = await prisma.payment.findUnique({
        where: { id: paymentId },
        select: { status: true },
      });
      if (current?.status === PaymentStatus.COMPLETED) {
        return { paymentId, clientToken };
      }
      await prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.FAILED, voucherId: null },
      });
    }
    await prisma.voucher.deleteMany({ where: { id: voucher.id, status: VoucherStatus.PENDING } });
    const message = error instanceof SnippeError ? error.message : "Malipo hayajaanza. Jaribu tena.";
    return { error: message };
  }
}

function billingError(error: unknown) {
  if (error instanceof SnippeError) {
    if (error.message.includes("SNIPPE_API_KEY")) {
      return "Mobile money billing is not configured on this server yet.";
    }
    return error.message;
  }
  return "The payment could not start. Try again.";
}

export async function startSaasSubscription(input: {
  organizationId: string;
  phone: string;
  amountTzs: number;
  plan: SubscriptionPlan;
}): Promise<{ paymentId: string; clientToken: string } | { error: string }> {
  const phone = normalizeTzPhone(input.phone);
  if (!phone) return { error: "Enter a Tanzanian phone number starting with 07 or 06." };

  const organization = await prisma.organization.findUnique({
    where: { id: input.organizationId },
    select: { id: true, name: true },
  });
  if (!organization) return { error: "Organization not found." };

  const idempotencyKey = `s${randomBytes(10).toString("hex")}`.slice(0, 30);
  const clientToken = randomBytes(16).toString("hex");
  const payment = await prisma.payment.create({
    data: {
      purpose: PaymentPurpose.SAAS_SUBSCRIPTION,
      paymentMode: PaymentMode.PLATFORM,
      subscriptionPlan: input.plan,
      amountTzs: input.amountTzs,
      phone,
      clientToken,
      idempotencyKey,
      organizationId: organization.id,
    },
  });

  try {
    const remote = await createMobileMoneyPush({
      purpose: "SAAS_SUBSCRIPTION",
      amountTzs: input.amountTzs,
      phone,
      idempotencyKey,
      webhookUrl: snippeWebhookUrl(),
      customer: {
        firstname: "Owner",
        lastname: organization.name.slice(0, 40) || "BandoSpot",
        email: `billing.${payment.id}@bandospot.net`,
      },
      metadata: {
        paymentId: payment.id,
        organizationId: organization.id,
        plan: input.plan,
      },
    });
    await prisma.payment.update({
      where: { id: payment.id },
      data: { snippeReference: remote.reference },
    });
    const remoteStatus = remote.status.toLowerCase();
    if (remoteStatus === "completed" || remoteStatus === "paid") {
      await fulfillSnippeReference(remote.reference, remote.amountTzs, null);
    }
    return { paymentId: payment.id, clientToken };
  } catch (error) {
    const current = await prisma.payment.findUnique({
      where: { id: payment.id },
      select: { status: true },
    });
    if (current?.status === PaymentStatus.COMPLETED) {
      return { paymentId: payment.id, clientToken };
    }
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: PaymentStatus.FAILED },
    });
    return { error: billingError(error) };
  }
}

async function fulfillSnippeReference(reference: string, amountTzs: number | null, eventId: string | null) {
  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { snippeReference: reference },
      include: {
        voucher: { include: { package: true } },
        organization: true,
      },
    });
    if (!payment) return;

    if (payment.status === PaymentStatus.COMPLETED) {
      if (eventId && payment.eventId === eventId) return;
      return;
    }

    if (payment.status !== PaymentStatus.PENDING) return;

    if (amountTzs !== null && amountTzs !== payment.amountTzs) {
      console.error("[BandoSpot fulfill] Snippe amount mismatch; settling at stored charge", {
        reference,
        paymentId: payment.id,
        chargedAmountTzs: payment.amountTzs,
        reportedAmountTzs: amountTzs,
      });
    }

    const now = new Date();
    let netAmountTzs: number | null = null;
    let platformFeeTzs: number | null = null;

    if (payment.purpose === PaymentPurpose.VOUCHER_PURCHASE) {
      if (!payment.macAddress || !payment.siteId || !payment.voucher?.package) {
        console.error("[BandoSpot fulfill] Voucher payment not fulfillable; leaving PENDING", {
          reference,
          paymentId: payment.id,
          hasMac: Boolean(payment.macAddress),
          hasSiteId: Boolean(payment.siteId),
          hasVoucherPackage: Boolean(payment.voucher?.package),
        });
        return;
      }

      platformFeeTzs = computePlatformFeeTzs(payment.amountTzs, payment.paymentMode);
      netAmountTzs = ownerNetTzs(payment.amountTzs, payment.paymentMode);

      const expiresAt = new Date(now.getTime() + payment.voucher.package.durationMins * 60_000);
      await tx.voucher.update({
        where: { id: payment.voucher.id },
        data: {
          status: VoucherStatus.ACTIVE,
          soldVia: SoldVia.SNIPPE,
          activatedAt: now,
          expiresAt,
        },
      });
      await saveSession(tx, {
        macAddress: payment.macAddress,
        ipAddress: payment.ipAddress ?? "0.0.0.0",
        deviceModel: payment.deviceModel ?? "Unknown device",
        osName: payment.osName ?? "Unknown",
        linkLogin: payment.linkLogin,
        chapId: payment.chapId,
        chapChallenge: payment.chapChallenge,
        siteId: payment.siteId,
        organizationId: payment.organizationId,
        voucherId: payment.voucher.id,
      });

      if (payment.paymentMode === PaymentMode.PLATFORM) {
        await tx.organization.update({
          where: { id: payment.organizationId },
          data: {
            walletBalanceTzs: { increment: netAmountTzs },
          },
        });
      }
    } else if (payment.purpose === PaymentPurpose.SAAS_SUBSCRIPTION) {
      const currentEnd = payment.organization.subscriptionEndsAt;
      const base = currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
      await tx.organization.update({
        where: { id: payment.organizationId },
        data: {
          subscriptionStatus: SubscriptionStatus.ACTIVE,
          subscriptionEndsAt: new Date(base.getTime() + 30 * DAY_MS),
          ...(payment.subscriptionPlan ? { subscriptionPlan: payment.subscriptionPlan } : {}),
        },
      });
    } else {
      console.error("[BandoSpot fulfill] Unknown payment purpose; leaving PENDING", {
        reference,
        paymentId: payment.id,
        purpose: payment.purpose,
      });
      return;
    }

    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: PaymentStatus.PENDING },
      data: {
        status: PaymentStatus.COMPLETED,
        eventId,
        ...(netAmountTzs !== null ? { netAmountTzs, platformFeeTzs } : {}),
      },
    });
    if (claimed.count !== 1) {
      throw new Error("PAYMENT_RACE");
    }
  }).catch((error: unknown) => {
    if (error instanceof Error && error.message === "PAYMENT_RACE") return;
    throw error;
  });
}

export async function markSnippePaymentFailed(reference: string) {
  const pendingPayments = await prisma.payment.findMany({
    where: { snippeReference: reference, status: PaymentStatus.PENDING },
    select: { id: true, voucherId: true },
  });
  if (pendingPayments.length === 0) return;

  const voucherIds = pendingPayments
    .map((p) => p.voucherId)
    .filter((id): id is string => Boolean(id));

  await prisma.$transaction([
    prisma.payment.updateMany({
      where: { id: { in: pendingPayments.map((p) => p.id) }, status: PaymentStatus.PENDING },
      data: { status: PaymentStatus.FAILED, voucherId: null },
    }),
    ...(voucherIds.length > 0
      ? [
          prisma.voucher.deleteMany({
            where: { id: { in: voucherIds }, status: VoucherStatus.PENDING },
          }),
        ]
      : []),
  ]);
}

export async function applySnippeEvent(event: SnippeWebhookEvent) {
  const reference = event.data?.reference;
  if (!reference) return;
  const type = (event.type ?? "").toLowerCase();
  const dataStatus = (event.data?.status ?? "").toLowerCase();

  if (type === "payment.completed" || type === "charge.completed" || dataStatus === "completed" || dataStatus === "paid") {
    await fulfillSnippeReference(reference, webhookAmountTzs(event), event.id ?? null);
    return;
  }
  if (
    type === "payment.failed" ||
    type === "payment.expired" ||
    type === "payment.voided" ||
    dataStatus === "failed" ||
    dataStatus === "expired" ||
    dataStatus === "voided"
  ) {
    await markSnippePaymentFailed(reference);
  }
}

export async function pollSaasPayment(paymentId: string, clientToken: string) {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, clientToken, purpose: PaymentPurpose.SAAS_SUBSCRIPTION },
  });
  if (!payment) return { error: "Payment not found." as const };

  if (payment.status === PaymentStatus.PENDING && payment.snippeReference) {
    try {
      const remote = await getMobileMoneyPayment(payment.snippeReference);
      const status = remote.status.toLowerCase();
      if (status === "completed" || status === "paid") {
        await fulfillSnippeReference(payment.snippeReference, remote.amountTzs, null);
      } else if (status === "failed" || status === "expired" || status === "voided") {
        await markSnippePaymentFailed(payment.snippeReference);
      }
    } catch (error) {
      if (error instanceof SnippeError && error.status === 400) {
        return { error: error.message as string };
      }
    }
  }

  const current = await prisma.payment.findUnique({
    where: { id: payment.id },
    select: { status: true },
  });
  if (!current || current.status === PaymentStatus.FAILED) return { status: "FAILED" as const };
  if (current.status === PaymentStatus.COMPLETED) return { status: "COMPLETED" as const };
  return { status: "PENDING" as const };
}

export async function pollVoucherPayment(paymentId: string, clientToken: string): Promise<
  | { status: "PENDING" }
  | { status: "FAILED" }
  | { status: "COMPLETED"; login: HotspotLogin; code: string }
  | { error: string }
> {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, clientToken, purpose: PaymentPurpose.VOUCHER_PURCHASE },
    include: {
      voucher: true,
      organization: { select: { customSnippeApiKey: true } },
    },
  });
  if (!payment) return { error: "Malipo hayapatikani." };

  if (payment.status === PaymentStatus.PENDING && payment.snippeReference) {
    try {
      const apiKeyOverride =
        payment.paymentMode === PaymentMode.CUSTOM_SNIPPE
          ? decryptSecret(payment.organization.customSnippeApiKey)
          : null;
      const remote = await getMobileMoneyPayment(payment.snippeReference, apiKeyOverride);
      const status = remote.status.toLowerCase();
      if (status === "completed" || status === "paid") {
        await fulfillSnippeReference(payment.snippeReference, remote.amountTzs, null);
      } else if (status === "failed" || status === "expired" || status === "voided") {
        await markSnippePaymentFailed(payment.snippeReference);
      }
    } catch (error) {
      if (error instanceof SnippeError && error.status === 400) {
        return { error: error.message };
      }
    }
  }

  const current = await prisma.payment.findUnique({
    where: { id: payment.id },
    include: { voucher: true },
  });
  if (!current?.voucher) return { status: "FAILED" };
  if (current.status === PaymentStatus.FAILED) return { status: "FAILED" };
  if (current.status !== PaymentStatus.COMPLETED) return { status: "PENDING" };

  return {
    status: "COMPLETED",
    code: current.voucher.code,
    login: loginFor(current.voucher.code, {
      linkLogin: current.linkLogin,
      chapId: current.chapId,
      chapChallenge: current.chapChallenge,
    }),
  };
}