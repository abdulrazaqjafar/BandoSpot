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
    <div className="flex flex-col gap-5 sm:gap-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[#10231f] sm:text-2xl">
          {t.devicesTitle}
        </h1>
        <p className="mt-1 text-sm text-[#243833]">{owner ? t.devicesOwner : t.devicesCashier}</p>
      </div>
      {sessions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {t.noDevices}
        </p>
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="grid gap-3 md:hidden">
            {sessions.map((session) => {
              const online = session.isOnline && now - session.lastSeenAt.getTime() < ONLINE_MS;
              return (
                <article key={session.id} className="panel p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#10231f]">
                        {session.deviceModel}
                      </p>
                      <p className="truncate text-xs text-[#3e524c]">
                        {session.osName} · {session.site.name}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        online
                          ? "bg-[#e7f5ef] text-[#0f6e56]"
                          : "bg-[#10231f]/8 text-[#3e524c]"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          online ? "bg-[#0f6e56]" : "bg-[#3e524c]/50"
                        }`}
                      />
                      {online ? t.online : t.offline}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#10231f]/8 pt-3 text-xs">
                    <div>
                      <p className="text-[#3e524c]">{t.mac}</p>
                      <p className="mt-0.5 truncate font-mono text-[#10231f]">{session.macAddress}</p>
                    </div>
                    <div>
                      <p className="text-[#3e524c]">{t.ip}</p>
                      <p className="mt-0.5 truncate font-mono text-[#10231f]">{session.ipAddress}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[#3e524c]">{t.voucher}</p>
                      <p className="mt-0.5 font-mono font-semibold text-[#10231f]">
                        {session.voucher?.code ?? t.none}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="panel hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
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
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            online
                              ? "bg-[#e7f5ef] text-[#0f6e56]"
                              : "bg-[#10231f]/8 text-[#3e524c]"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              online ? "bg-[#0f6e56]" : "bg-[#3e524c]/50"
                            }`}
                          />
                          {online ? t.online : t.offline}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{session.macAddress}</td>
                      <td className="px-4 py-3 font-mono text-xs">{session.ipAddress}</td>
                      <td className="px-4 py-3">{session.deviceModel}</td>
                      <td className="px-4 py-3">{session.osName}</td>
                      <td className="px-4 py-3 font-mono font-medium">
                        {session.voucher?.code ?? t.none}
                      </td>
                      <td className="px-4 py-3">{session.site.name}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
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