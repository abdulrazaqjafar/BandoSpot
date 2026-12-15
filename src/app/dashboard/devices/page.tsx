import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import { LiveAnalyticsPanel } from "@/components/dashboard/live-analytics-panel";
import { Role } from "@prisma/client";
import { isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { ui } from "@/lib/ui-copy";

const ONLINE_MS = 5 * 60 * 1000;

async function DevicesPanel() {
  const user = await requireUser();
  const t = ui(await getLocale()).dash;
  const owner = isOwner(user.role);
  const sessions = await prisma.deviceSession.findMany({
    where:
      user.role === Role.SITE_CASHIER
        ? { organizationId: user.organizationId, siteId: user.assignedSiteId ?? "unassigned" }
        : { organizationId: user.organizationId },
    orderBy: [{ isOnline: "desc" }, { lastSeenAt: "desc" }],
    take: 100,
    include: {
      site: { select: { name: true } },
      voucher: { select: { code: true } },
    },
  });
  const now = Date.now();
  const initialItems = sessions.map((s) => ({
    id: s.id,
    macAddress: s.macAddress,
    ipAddress: s.ipAddress,
    deviceModel: s.deviceModel,
    osName: s.osName,
    siteName: s.site.name,
    voucherCode: s.voucher?.code ?? null,
    online: s.isOnline && now - s.lastSeenAt.getTime() < ONLINE_MS,
    downloadBps: s.downloadBps,
    uploadBps: s.uploadBps,
    signalDbm: s.signalDbm,
    distanceMeters: s.distanceMeters,
    lastSeenAt: s.lastSeenAt.toISOString(),
  }));

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#10231f] sm:text-2xl">
          {t.devicesTitle}
        </h1>
        <p className="mt-1 text-sm text-[#243833]">
          {owner
            ? "Fuatilia kasi ya sasa (Download/Upload), hali ya matumizi, na umbali wa kila mtumiaji."
            : t.devicesCashier}
        </p>
      </div>
      <LiveAnalyticsPanel initialItems={initialItems} />
    </div>
  );
}

export default function DevicesPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DevicesPanel />
    </Suspense>
  );
}
