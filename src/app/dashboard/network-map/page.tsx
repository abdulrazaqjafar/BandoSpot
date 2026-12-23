import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import {
  NetworkMapView,
  type NetworkSessionRow,
  type RouterHealthRow,
  type TodayCollectionRow,
} from "@/components/dashboard/network-map-view";
import { guardTenantDashboard } from "@/lib/platform-admin-dashboard";
import { prisma } from "@/lib/prisma";
import { PaymentStatus, Role } from "@prisma/client";

const ONLINE_MS = 5 * 60 * 1000;

async function NetworkMapPanel() {
  const user = await guardTenantDashboard();
  const isCashier = user.role === Role.SITE_CASHIER;
  const siteScope = isCashier
    ? { id: user.assignedSiteId ?? "unassigned", organizationId: user.organizationId }
    : { organizationId: user.organizationId };

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [sites, sessions, todayPayments] = await Promise.all([
    prisma.site.findMany({
      where: siteScope,
      orderBy: { name: "asc" },
      select: { id: true, name: true, location: true, nasIdentifier: true },
    }),
    prisma.deviceSession.findMany({
      where: isCashier
        ? { organizationId: user.organizationId, siteId: user.assignedSiteId ?? "unassigned" }
        : { organizationId: user.organizationId },
      orderBy: { lastSeenAt: "desc" },
      take: 100,
      include: {
        site: { select: { id: true, name: true } },
        voucher: { select: { code: true } },
      },
    }),
    prisma.payment.findMany({
      where: {
        organizationId: user.organizationId,
        status: PaymentStatus.COMPLETED,
        createdAt: { gte: startOfToday },
        ...(isCashier ? { siteId: user.assignedSiteId ?? "unassigned" } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { site: { select: { name: true } } },
    }),
  ]);

  const now = Date.now();
  const onlineSessions = sessions.filter((s) => s.isOnline && now - s.lastSeenAt.getTime() < ONLINE_MS);

  const bandwidthOutBytes = onlineSessions.reduce(
    (sum, s) => sum + Number(s.lastBytesOut ?? 0),
    0,
  );

  const activeBySite = new Map<string, number>();
  for (const s of onlineSessions) {
    activeBySite.set(s.siteId, (activeBySite.get(s.siteId) ?? 0) + 1);
  }

  const routers: RouterHealthRow[] = sites.map((site) => {
    const count = activeBySite.get(site.id) ?? 0;
    return {
      id: site.id,
      name: site.name,
      location: site.location,
      nasIdentifier: site.nasIdentifier,
      online: count > 0,
      activeSessions: count,
    };
  });

  const routersOnline = routers.filter((r) => r.online).length;
  const collectionsTodayTzs = todayPayments.reduce((sum, p) => sum + (p.amountTzs || 0), 0);

  const liveSessionRows: NetworkSessionRow[] = onlineSessions.slice(0, 12).map((s) => ({
    id: s.id,
    voucherCode: s.voucher?.code ?? null,
    deviceModel: s.deviceModel,
    ipAddress: s.ipAddress,
    siteName: s.site.name,
    downloadBps: s.downloadBps,
    uploadBps: s.uploadBps,
    lastSeenLabel: new Date(s.lastSeenAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
  }));

  const collectionRows: TodayCollectionRow[] = todayPayments.map((p) => ({
    id: p.id,
    siteName: p.site?.name ?? "Portal",
    amountTzs: p.amountTzs,
    provider: String(p.paymentMode),
    whenLabel: new Date(p.createdAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
  }));

  return (
    <NetworkMapView
      activeSessionsCount={onlineSessions.length}
      bandwidthOutBytes={bandwidthOutBytes}
      routersOnline={routersOnline}
      routersTotal={routers.length}
      collectionsTodayTzs={collectionsTodayTzs}
      liveSessions={liveSessionRows}
      routers={routers}
      collections={collectionRows}
    />
  );
}

export default function NetworkMapPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <NetworkMapPanel />
    </Suspense>
  );
}
