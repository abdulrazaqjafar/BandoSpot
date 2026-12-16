import { Role, VoucherStatus } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const ONLINE_MS = 5 * 60 * 1000;

export async function GET() {
  const user = await requireUser();
  const sessions = await prisma.deviceSession.findMany({
    where:
      user.role === Role.SITE_CASHIER
        ? { organizationId: user.organizationId, siteId: user.assignedSiteId ?? "unassigned" }
        : { organizationId: user.organizationId },
    orderBy: [{ isOnline: "desc" }, { lastSeenAt: "desc" }],
    take: 100,
    include: {
      site: { select: { name: true } },
      voucher: {
        select: {
          code: true,
          activatedAt: true,
          expiresAt: true,
          package: { select: { name: true, durationMins: true } },
        },
      },
    },
  });

  const now = Date.now();
  const items = await Promise.all(
    sessions.map(async (s) => {
      let voucher = s.voucher;
      if (!voucher) {
        const fallbackSession = await prisma.deviceSession.findFirst({
          where: {
            siteId: s.siteId,
            macAddress: s.macAddress,
            voucherId: { not: null },
          },
          orderBy: { lastSeenAt: "desc" },
          select: {
            voucher: {
              select: {
                code: true,
                status: true,
                activatedAt: true,
                expiresAt: true,
                package: { select: { name: true, durationMins: true } },
              },
            },
          },
        });
        if (fallbackSession?.voucher && fallbackSession.voucher.status === VoucherStatus.ACTIVE) {
          voucher = fallbackSession.voucher;
        }
      }

      let computedExpiresAt: string | null = null;
      if (voucher?.expiresAt) {
        computedExpiresAt = voucher.expiresAt.toISOString();
      } else if (voucher?.activatedAt && voucher.package?.durationMins) {
        computedExpiresAt = new Date(
          voucher.activatedAt.getTime() + voucher.package.durationMins * 60 * 1000,
        ).toISOString();
      }

      return {
        id: s.id,
        macAddress: s.macAddress,
        ipAddress: s.ipAddress,
        deviceModel: s.deviceModel,
        osName: s.osName,
        siteName: s.site.name,
        voucherCode: voucher?.code ?? null,
        packageName: voucher?.package?.name ?? null,
        expiresAt: computedExpiresAt,
        online: s.isOnline && now - s.lastSeenAt.getTime() < ONLINE_MS,
        downloadBps: s.downloadBps,
        uploadBps: s.uploadBps,
        lastBytesIn: s.lastBytesIn.toString(),
        lastBytesOut: s.lastBytesOut.toString(),
        signalDbm: s.signalDbm,
        distanceMeters: s.distanceMeters,
        lastSeenAt: s.lastSeenAt.toISOString(),
      };
    }),
  );

  return Response.json({ items });
}
