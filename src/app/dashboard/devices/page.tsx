import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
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
    orderBy: { lastSeenAt: "desc" },
    take: 100,
    include: {
      site: { select: { name: true } },
      voucher: { select: { code: true } },
    },
  });
  const now = Date.now();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.devicesTitle}</h1>
        <p className="mt-1 text-sm text-[#243833]">{owner ? t.devicesOwner : t.devicesCashier}</p>
      </div>
      {sessions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {t.noDevices}
        </p>
      ) : (
        <div className="overflow-x-auto panel">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#f7f4ee] text-[#3e524c]">
              <tr>
                <th className="px-4 py-3 font-medium">{t.status}</th>
                <th className="px-4 py-3 font-medium">{t.mac}</th>
                <th className="px-4 py-3 font-medium">{t.ip}</th>
                <th className="px-4 py-3 font-medium">{t.device}</th>
                <th className="px-4 py-3 font-medium">{t.os}</th>
                <th className="px-4 py-3 font-medium">{t.voucher}</th>
                <th className="px-4 py-3 font-medium">{t.site}</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const online = session.isOnline && now - session.lastSeenAt.getTime() < ONLINE_MS;
                return (
                  <tr key={session.id} className="border-t border-[#10231f]/8">
                    <td className="px-4 py-3">
                      <span className={online ? "font-medium text-[#0f6e56]" : "text-[#3e524c]"}>
                        {online ? t.online : t.offline}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{session.macAddress}</td>
                    <td className="px-4 py-3 font-mono text-xs">{session.ipAddress}</td>
                    <td className="px-4 py-3">{session.deviceModel}</td>
                    <td className="px-4 py-3">{session.osName}</td>
                    <td className="px-4 py-3 font-mono">{session.voucher?.code ?? t.none}</td>
                    <td className="px-4 py-3">{session.site.name}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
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
