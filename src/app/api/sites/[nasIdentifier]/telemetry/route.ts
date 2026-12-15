import { prisma } from "@/lib/prisma";
import { secretMatches } from "@/lib/radius-packet";

type TelemetryClient = {
  mac: string;
  ip?: string;
  bytesIn?: number;
  bytesOut?: number;
  signalDbm?: number | null;
  distanceMeters?: number | null;
};

function estimateDistanceMeters(signalDbm: number | null, rawDistance: number | null): number | null {
  if (rawDistance !== null && Number.isFinite(rawDistance) && rawDistance > 0) {
    return Math.round(rawDistance);
  }
  if (signalDbm === null || !Number.isFinite(signalDbm)) return null;
  const exp = (-40 - signalDbm) / 27;
  const meters = Math.round(Math.pow(10, exp));
  return Math.max(1, Math.min(meters, 500));
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ nasIdentifier: string }> },
) {
  const { nasIdentifier } = await params;
  const secret = request.headers.get("x-radius-secret")?.trim() ?? "";
  if (!secret) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const site = await prisma.site.findUnique({
    where: { nasIdentifier },
    select: { id: true, organizationId: true, radiusSecret: true },
  });
  const sharedSecret = process.env.RADIUS_SHARED_SECRET?.trim();
  const valid =
    site &&
    (secretMatches(site.radiusSecret, secret) ||
      (sharedSecret ? secretMatches(sharedSecret, secret) : false));

  if (!site || !valid) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as { clients?: TelemetryClient[] } | null;
  const clients = Array.isArray(payload?.clients) ? payload.clients : [];
  const now = new Date();
  const activeMacs = new Set<string>();

  for (const item of clients) {
    const mac = (item.mac ?? "").trim().toUpperCase().replaceAll("-", ":");
    if (!/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)) continue;
    activeMacs.add(mac);

    const bytesIn = BigInt(Math.max(0, Math.floor(Number(item.bytesIn ?? 0))));
    const bytesOut = BigInt(Math.max(0, Math.floor(Number(item.bytesOut ?? 0))));
    const signalDbm =
      typeof item.signalDbm === "number" && Number.isFinite(item.signalDbm)
        ? Math.round(item.signalDbm)
        : null;
    const distanceMeters = estimateDistanceMeters(
      signalDbm,
      typeof item.distanceMeters === "number" ? item.distanceMeters : null,
    );

    const existing = await prisma.deviceSession.findUnique({
      where: { siteId_macAddress: { siteId: site.id, macAddress: mac } },
      select: { lastBytesIn: true, lastBytesOut: true, lastSeenAt: true },
    });

    let downloadBps = 0;
    let uploadBps = 0;
    if (existing) {
      const elapsedSec = Math.max(1, (now.getTime() - existing.lastSeenAt.getTime()) / 1000);
      if (elapsedSec <= 120) {
        const deltaDown = bytesOut >= existing.lastBytesOut ? Number(bytesOut - existing.lastBytesOut) : 0;
        const deltaUp = bytesIn >= existing.lastBytesIn ? Number(bytesIn - existing.lastBytesIn) : 0;
        downloadBps = Math.round((deltaDown * 8) / elapsedSec);
        uploadBps = Math.round((deltaUp * 8) / elapsedSec);
      }
    }

    await prisma.deviceSession.upsert({
      where: { siteId_macAddress: { siteId: site.id, macAddress: mac } },
      create: {
        macAddress: mac,
        ipAddress: (item.ip ?? "0.0.0.0").trim() || "0.0.0.0",
        deviceModel: "Hotspot client",
        osName: "Unknown",
        siteId: site.id,
        organizationId: site.organizationId,
        downloadBps,
        uploadBps,
        lastBytesIn: bytesIn,
        lastBytesOut: bytesOut,
        signalDbm,
        distanceMeters,
        isOnline: true,
        lastSeenAt: now,
      },
      update: {
        ...(item.ip ? { ipAddress: item.ip.trim() } : {}),
        downloadBps,
        uploadBps,
        lastBytesIn: bytesIn,
        lastBytesOut: bytesOut,
        ...(signalDbm !== null ? { signalDbm } : {}),
        ...(distanceMeters !== null ? { distanceMeters } : {}),
        isOnline: true,
        lastSeenAt: now,
      },
    });
  }

  return Response.json({ ok: true, updated: activeMacs.size });
}
