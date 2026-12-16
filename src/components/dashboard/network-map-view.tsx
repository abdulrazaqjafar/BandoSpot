"use client";

import { useLocale } from "@/components/locale-provider";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Activity, CreditCard, Radio, RefreshCw, Router, Users } from "lucide-react";

export type NetworkSessionRow = {
  id: string;
  voucherCode: string | null;
  deviceModel: string;
  ipAddress: string;
  siteName: string;
  downloadBps: number;
  uploadBps: number;
  lastSeenLabel: string;
};

export type RouterHealthRow = {
  id: string;
  name: string;
  location: string;
  nasIdentifier: string;
  online: boolean;
  activeSessions: number;
};

export type TodayCollectionRow = {
  id: string;
  siteName: string;
  amountTzs: number;
  provider: string;
  whenLabel: string;
};

const SEP = " \u00B7 ";
const EM_DASH = "\u2014";

function formatBytesOut(rawBytes: number): string {
  if (!Number.isFinite(rawBytes) || rawBytes <= 0) return "0 B";
  if (rawBytes < 1024) return Math.round(rawBytes) + " B";
  if (rawBytes < 1024 * 1024) return (rawBytes / 1024).toFixed(1) + " KB";
  if (rawBytes < 1024 * 1024 * 1024) return (rawBytes / (1024 * 1024)).toFixed(1) + " MB";
  return (rawBytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function formatSpeed(bps: number): string {
  if (!bps || bps < 1000) return Math.max(0, Math.round(bps)) + " bps";
  if (bps < 1000000) return (bps / 1000).toFixed(0) + " Kbps";
  return (bps / 1000000).toFixed(2) + " Mbps";
}

export function NetworkMapView({
  activeSessionsCount,
  bandwidthOutBytes,
  routersOnline,
  routersTotal,
  collectionsTodayTzs,
  liveSessions,
  routers,
  collections,
}: {
  activeSessionsCount: number;
  bandwidthOutBytes: number;
  routersOnline: number;
  routersTotal: number;
  collectionsTodayTzs: number;
  liveSessions: NetworkSessionRow[];
  routers: RouterHealthRow[];
  collections: TodayCollectionRow[];
}) {
  const locale = useLocale();
  const isSw = locale === "sw";
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    setTimeout(() => setRefreshing(false), 600);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header: NETWORK / Network map + Refresh */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[#0f6e56]">
            Network
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#10231f]">{isSw ? "Ramani ya mtandao" : "Network map"}</h1>
          <p className="mt-1 text-sm text-[#3e524c]">
            Router health, live sessions, bandwidth, and today\u2019s payment collections.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#10231f]/15 bg-white px-4 text-sm font-semibold text-[#10231f] transition hover:bg-[#f7f4ee]"
        >
          <RefreshCw className={"size-4 text-[#0f6e56] " + (refreshing ? "animate-spin" : "")} />
          Refresh
        </button>
      </div>

      {/* 4 Top KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="panel flex flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Active Sessions
            </span>
            <Activity className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            {activeSessionsCount}
          </p>
        </div>

        <div className="panel flex flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Bandwidth Out
            </span>
            <Radio className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            {formatBytesOut(bandwidthOutBytes)}
          </p>
        </div>

        <div className="panel flex flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Routers Online
            </span>
            <Router className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            {routersOnline}/{routersTotal}
          </p>
        </div>

        <div className="panel flex flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
              Collections Today
            </span>
            <CreditCard className="size-4 text-[#0f6e56]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-[#10231f]">
            TSh {collectionsTodayTzs.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Middle Row: Live sessions + Router health */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Vikao hai" : "Live sessions"}</h2>
              <p className="text-xs text-[#3e524c]">{isSw ? "Kutoka uhasibu wa FreeRADIUS na telemetry" : "From FreeRADIUS accounting & telemetry"}</p>
            </div>
            <Users className="size-4 text-[#0f6e56]" />
          </div>

          {liveSessions.length === 0 ? (
            <p className="py-6 text-sm text-[#3e524c]">No active sessions.</p>
          ) : (
            <div className="divide-y divide-[#10231f]/10">
              {liveSessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                  <div>
                    <p className="font-mono font-semibold text-[#10231f]">
                      {s.voucherCode ?? s.deviceModel}
                    </p>
                    <p className="text-[#3e524c]">
                      {s.siteName}{SEP}{s.ipAddress}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-semibold text-[#0f6e56]">{formatSpeed(s.downloadBps)}</p>
                    <p className="text-[11px] text-[#3e524c]">{s.lastSeenLabel}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel p-5">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Afya ya router" : "Router health"}</h2>
              <p className="text-xs text-[#3e524c]">{isSw ? "Hali ya MikroTik NAS na vikao hai kwa kila site" : "MikroTik NAS status & active sessions per site"}</p>
            </div>
            <Router className="size-4 text-[#0f6e56]" />
          </div>

          {routers.length === 0 ? (
            <p className="py-6 text-sm text-[#3e524c]">No sites configured yet.</p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {routers.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between rounded-xl border border-[#10231f]/10 bg-[#faf9f6] px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#10231f]">{r.name}</p>
                    <p className="font-mono text-xs text-[#3e524c]">
                      NAS: {r.nasIdentifier}{SEP}{r.activeSessions} sessions
                    </p>
                  </div>
                  <span
                    className={
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold "
                      + (r.online
                          ? "bg-[#e7f5ef] text-[#0c5a47]"
                          : "bg-[#10231f]/8 text-[#3e524c]")
                    }
                  >
                    {r.online ? "online" : "standby"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Row: Payment collections today */}
      <section className="panel overflow-hidden">
        <div className="border-b border-[#10231f]/10 px-5 py-4">
          <h2 className="text-base font-bold text-[#10231f]">{isSw ? "Makusanyo ya malipo" : "Payment collections"}</h2>
          <p className="text-xs text-[#3e524c]">{isSw ? "Mauzo yaliyofanikiwa kwenye portal leo" : "Successful portal sales today"}</p>
        </div>

        {collections.length === 0 ? (
          <p className="px-5 py-8 text-sm text-[#3e524c]">No collections yet today.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#10231f]/10 bg-[#faf9f6] text-xs font-semibold uppercase text-[#3e524c]">
                <tr>
                  <th className="px-5 py-3">{isSw ? "Site" : "Site"}</th>
                  <th className="px-4 py-3">{isSw ? "Kiasi" : "Amount"}</th>
                  <th className="px-4 py-3">{isSw ? "Mtoa huduma" : "Provider"}</th>
                  <th className="px-5 py-3 text-right">{isSw ? "Wakati" : "When"}</th>
                </tr>
              </thead>
              <tbody>
                {collections.map((c) => (
                  <tr key={c.id} className="border-t border-[#10231f]/8">
                    <td className="px-5 py-3 font-medium text-[#10231f]">{c.siteName || EM_DASH}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0f6e56]">
                      TSh {c.amountTzs.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#3e524c]">{c.provider}</td>
                    <td className="px-5 py-3 text-right font-mono text-xs text-[#3e524c]">
                      {c.whenLabel}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
