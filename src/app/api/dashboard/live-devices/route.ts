import { Role } from "@prisma/client";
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
      voucher: { select: { code: true, expiresAt: true } },
    },
  });

  const now = Date.now();
  const items = sessions.map((s) => ({
    id: s.id,
    macAddress: s.macAddress,
    ipAddress: s.ipAddress,
    deviceModel: s.deviceModel,
    osName: s.osName,
    siteName: s.site.name,
    voucherCode: s.voucher?.code ?? null,
    expiresAt: s.voucher?.expiresAt ? s.voucher.expiresAt.toISOString() : null,
    online: s.isOnline && now - s.lastSeenAt.getTime() < ONLINE_MS,
    downloadBps: s.downloadBps,
    uploadBps: s.uploadBps,
    lastBytesIn: s.lastBytesIn.toString(),
    lastBytesOut: s.lastBytesOut.toString(),
    signalDbm: s.signalDbm,
    distanceMeters: s.distanceMeters,
    lastSeenAt: s.lastSeenAt.toISOString(),
  }));

  return Response.json({ items });
}
