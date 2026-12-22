import "server-only";

import { VoucherStatus } from "@prisma/client";
import { getAccessState } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import {
  acceptReply,
  accountingKind,
  radiusAttribute,
  radiusCredentials,
  rateLimit,
  readLatencyMs,
  rejectReply,
  secretMatches,
} from "@/lib/radius-packet";

const VOUCHER_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

async function authenticate(request: Request, body: unknown) {
  const credentials = radiusCredentials(request, body);
  if (!credentials) return { error: "unauthorized" as const };
  const site = await prisma.site.findUnique({
    where: { nasIdentifier: credentials.nasIdentifier },
    select: {
      id: true,
      organizationId: true,
      radiusSecret: true,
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
  const sharedSecret = process.env.RADIUS_SHARED_SECRET?.trim();
  const validSecret =
    secretMatches(site?.radiusSecret ?? "", credentials.secret) ||
    (sharedSecret ? secretMatches(sharedSecret, credentials.secret) : false);
  if (!site || !validSecret) {
    return { error: "unauthorized" as const };
  }
  return { site };
}

function macOf(body: unknown) {
  const mac = (radiusAttribute(body, "Calling-Station-Id")?.toUpperCase() ?? "").replaceAll("-", ":");
  if (!mac || mac.length > 32) return null;
  return mac;
}

function ipOf(body: unknown) {
  const ip = radiusAttribute(body, "Framed-IP-Address") ?? "";
  if (!ip || ip.length > 64) return null;
  return ip;
}

async function expireVoucher(voucherId: string) {
  await prisma.$transaction([
    prisma.voucher.update({ where: { id: voucherId }, data: { status: VoucherStatus.EXPIRED } }),
    prisma.deviceSession.updateMany({ where: { voucherId }, data: { isOnline: false } }),
  ]);
}

export async function authorizeRadius(request: Request, body: unknown) {
  const auth = await authenticate(request, body);
  if ("error" in auth) return { status: 401, body: { error: "Unauthorized" } };
  if (!getAccessState(auth.site.organization).allowed) {
    return { status: 403, body: rejectReply("Subscription inactive") };
  }

  const rawUser = (radiusAttribute(body, "User-Name") ?? "").trim().toUpperCase();
  const isMacUser = /^([0-9A-F]{2}[:-]){5}[0-9A-F]{2}$/.test(rawUser);

  if (isMacUser) {
    const normalizedMac = rawUser.replaceAll("-", ":");
    const now = new Date();
    const session = await prisma.deviceSession.findUnique({
      where: { siteId_macAddress: { siteId: auth.site.id, macAddress: normalizedMac } },
      include: { voucher: { include: { package: true } } },
    });
    const v = session?.voucher;
    if (!v || v.siteId !== auth.site.id || v.status !== VoucherStatus.ACTIVE || !v.expiresAt || v.expiresAt.getTime() <= now.getTime()) {
      if (v && v.status === VoucherStatus.ACTIVE && v.expiresAt && v.expiresAt.getTime() <= now.getTime()) {
        await expireVoucher(v.id);
      }
      return { status: 403, body: rejectReply("No active session for device") };
    }
    const timeoutSeconds = Math.floor((v.expiresAt.getTime() - now.getTime()) / 1000);
    const limit = rateLimit(v.package.uploadSpeed, v.package.downloadSpeed);
    if (timeoutSeconds <= 0 || !limit) {
      return { status: 403, body: rejectReply("Session expired") };
    }
    await prisma.deviceSession.update({
      where: { id: session.id },
      data: { isOnline: true, lastSeenAt: now, ...(ipOf(body) ? { ipAddress: ipOf(body)! } : {}) },
    });
    return { status: 200, body: acceptReply(timeoutSeconds, limit) };
  }

  const code = rawUser;
  if (!VOUCHER_CODE.test(code)) {
    return { status: 403, body: rejectReply("Voucher not found") };
  }

  const now = new Date();
  type Decision =
    | { ok: false; message: string; expireId?: string }
    | { ok: true; timeoutSeconds: number; limit: string };

  const decision: Decision = await prisma.$transaction(async (tx) => {
    const voucher = await tx.voucher.findUnique({
      where: { code },
      include: { package: true },
    });
    if (!voucher || voucher.siteId !== auth.site.id) {
      return { ok: false, message: "Voucher not found" };
    }
    if (voucher.status === VoucherStatus.PENDING) {
      return { ok: false, message: "Voucher is not paid" };
    }
    if (voucher.status === VoucherStatus.EXPIRED || (voucher.expiresAt && voucher.expiresAt.getTime() <= now.getTime())) {
      return { ok: false, message: "Voucher expired", expireId: voucher.id };
    }
    if (voucher.status !== VoucherStatus.UNUSED && voucher.status !== VoucherStatus.ACTIVE) {
      return { ok: false, message: "Voucher not found" };
    }

    const mac = macOf(body);
    if (mac) {
      const sameDevice = await tx.deviceSession.findUnique({
        where: { siteId_macAddress: { siteId: auth.site.id, macAddress: mac } },
        select: { voucherId: true },
      });
      if (sameDevice?.voucherId !== voucher.id) {
        const devices = await tx.deviceSession.count({ where: { voucherId: voucher.id } });
        if (voucher.status === VoucherStatus.ACTIVE && devices >= voucher.package.maxDevices) {
          return { ok: false, message: "Voucher device limit reached" };
        }
      }
    }

    const expiresAt = voucher.expiresAt ?? new Date(now.getTime() + voucher.package.durationMins * 60_000);
    const timeoutSeconds = Math.floor((expiresAt.getTime() - now.getTime()) / 1000);
    if (timeoutSeconds <= 0) return { ok: false, message: "Voucher expired", expireId: voucher.id };

    const limit = rateLimit(voucher.package.uploadSpeed, voucher.package.downloadSpeed);
    if (!limit) return { ok: false, message: "Package has no bandwidth limit" };

    await tx.voucher.update({
      where: { id: voucher.id },
      data: {
        status: VoucherStatus.ACTIVE,
        activatedAt: voucher.activatedAt ?? now,
        expiresAt,
      },
    });

    if (mac) {
      await tx.deviceSession.upsert({
        where: { siteId_macAddress: { siteId: auth.site.id, macAddress: mac } },
        create: {
          macAddress: mac,
          ipAddress: ipOf(body) ?? "0.0.0.0",
          deviceModel: "Hotspot client",
          osName: "Unknown",
          voucherId: voucher.id,
          siteId: auth.site.id,
          organizationId: auth.site.organizationId,
          isOnline: true,
          lastSeenAt: now,
        },
        update: {
          ...(ipOf(body) ? { ipAddress: ipOf(body)! } : {}),
          voucherId: voucher.id,
          isOnline: true,
          lastSeenAt: now,
        },
      });
    }

    return { ok: true as const, timeoutSeconds, limit };
  });

  if (!decision.ok) {
    if (decision.expireId) await expireVoucher(decision.expireId);
    return { status: 403, body: rejectReply(decision.message) };
  }
  return { status: 200, body: acceptReply(decision.timeoutSeconds, decision.limit) };
}

export async function accountRadius(request: Request, body: unknown) {
  const auth = await authenticate(request, body);
  if ("error" in auth) return { status: 401, body: { error: "Unauthorized" } };

  const kind = accountingKind(body);
  const rawUser = (radiusAttribute(body, "User-Name") ?? "").trim().toUpperCase();
  const mac = macOf(body) ?? (/^([0-9A-F]{2}[:-]){5}[0-9A-F]{2}$/.test(rawUser) ? rawUser.replaceAll("-", ":") : null);
  const code = VOUCHER_CODE.test(rawUser) ? rawUser : null;
  if (!kind || !mac) {
    return { status: 400, body: { error: "Accounting packet is incomplete." } };
  }

  const voucher = code
    ? await prisma.voucher.findUnique({
        where: { code },
        select: { id: true, siteId: true, expiresAt: true, status: true },
      })
    : await prisma.deviceSession
        .findUnique({
          where: { siteId_macAddress: { siteId: auth.site.id, macAddress: mac } },
          select: { voucher: { select: { id: true, siteId: true, expiresAt: true, status: true } } },
        })
        .then((session) => session?.voucher ?? null);
  if (!voucher || voucher.siteId !== auth.site.id) {
    return { status: 200, body: { ok: true, ignored: true } };
  }

  const now = new Date();
  const expired =
    voucher.status === VoucherStatus.EXPIRED ||
    (voucher.expiresAt !== null && voucher.expiresAt.getTime() <= now.getTime());
  const online = !expired && kind !== "stop";
  const latencyMs = readLatencyMs(body);
  const ipAddress = ipOf(body);

  await prisma.deviceSession.upsert({
    where: { siteId_macAddress: { siteId: auth.site.id, macAddress: mac } },
    create: {
      macAddress: mac,
      ipAddress: ipAddress ?? "0.0.0.0",
      deviceModel: "Hotspot client",
      osName: "Unknown",
      voucherId: voucher.id,
      siteId: auth.site.id,
      organizationId: auth.site.organizationId,
      isOnline: online,
      lastSeenAt: now,
      ...(latencyMs === null ? {} : { latencyMs }),
    },
    update: {
      voucherId: voucher.id,
      isOnline: online,
      lastSeenAt: now,
      ...(ipAddress ? { ipAddress } : {}),
      ...(latencyMs === null ? {} : { latencyMs }),
    },
  });

  if (expired && voucher.status !== VoucherStatus.EXPIRED) {
    await expireVoucher(voucher.id);
  }

  return { status: 200, body: { ok: true } };
}
