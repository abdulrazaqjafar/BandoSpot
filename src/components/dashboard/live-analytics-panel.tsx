"use client";

import { useEffect, useState } from "react";
import { Activity, ArrowDown, ArrowUp, MapPin, Wifi } from "lucide-react";

export type LiveDeviceItem = {
  id: string;
  macAddress: string;
  ipAddress: string;
  deviceModel: string;
  osName: string;
  siteName: string;
  voucherCode: string | null;
  online: boolean;
  downloadBps: number;
  uploadBps: number;
  signalDbm: number | null;
  distanceMeters: number | null;
  lastSeenAt: string;
};

function formatSpeed(bps: number): string {
  if (!bps || bps < 1000) return Math.max(0, Math.round(bps)) + " bps";
  if (bps < 1000000) return (bps / 1000).toFixed(0) + " Kbps";
  return (bps / 1000000).toFixed(2) + " Mbps";
}

function formatDistance(meters: number | null, signalDbm: number | null): string {
  if (meters === null && signalDbm === null) return "?";
  const distText = meters !== null ? "~" + meters + "m" : "";
  const sigText = signalDbm !== null ? signalDbm + " dBm" : "";
  return [distText, sigText].filter(Boolean).join(" ? ");
}

export function LiveAnalyticsPanel({
  initialItems,
  compact = false,
}: {
  initialItems: LiveDeviceItem[];
  compact?: boolean;
}) {
  const [items, setItems] = useState<LiveDeviceItem[]>(initialItems);

  useEffect(() => {
    let active = true;
    const poll = async () => {
      try {
        const res = await fetch("/api/dashboard/live-devices", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { items?: LiveDeviceItem[] };
        if (active && Array.isArray(data.items)) {
          setItems(data.items);
        }
      } catch {
        // ignore transient errors
      }
    };
    const timer = setInterval(poll, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const visible = compact ? items.filter((i) => i.online).slice(0, 8) : items;

  if (visible.length === 0) {
    return (
      <div className="panel p-5 text-sm text-[#3e524c]">
        Hakuna mtumiaji aliye online kwa sasa. Takwimu za live speed na umbali zitaonekana hapa mara tu mteja atakapounganishwa.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:hidden">
        {visible.map((d) => {
          const isUsing = d.online && d.downloadBps + d.uploadBps >= 5000;
          const badgeClass = !d.online
            ? "bg-[#10231f]/8 text-[#3e524c]"
            : isUsing
              ? "bg-[#e7f5ef] text-[#0f6e56]"
              : "bg-amber-100 text-amber-800";
          return (
            <article key={d.id} className="panel p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#10231f]">
                    {d.voucherCode ?? d.deviceModel}
                  </p>
                  <p className="truncate font-mono text-xs text-[#3e524c]">
                    {d.macAddress} ? {d.siteName}
                  </p>
                </div>
                <span className={"inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold " + badgeClass}>
                  <Activity className="size-3" />
                  {!d.online ? "Offline" : isUsing ? "Anatumia" : "Idle"}
                </span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#10231f]/8 pt-3 text-xs">
                <div>
                  <p className="flex items-center gap-1 text-[#3e524c]">
                    <ArrowDown className="size-3 text-[#0f6e56]" /> Download
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[#10231f]">
                    {formatSpeed(d.downloadBps)}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[#3e524c]">
                    <ArrowUp className="size-3 text-amber-600" /> Upload
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[#10231f]">
                    {formatSpeed(d.uploadBps)}
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[#3e524c]">
                    <MapPin className="size-3 text-[#0f6e56]" /> Umbali
                  </p>
                  <p className="mt-0.5 font-mono font-semibold text-[#10231f]">
                    {formatDistance(d.distanceMeters, d.signalDbm)}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="panel hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f7f4ee] text-[#3e524c]">
            <tr>
              <th className="px-4 py-3 font-medium">Hali</th>
              <th className="px-4 py-3 font-medium">Vocha / Kifaa</th>
              <th className="px-4 py-3 font-medium">Download</th>
              <th className="px-4 py-3 font-medium">Upload</th>
              <th className="px-4 py-3 font-medium">Umbali (Signal)</th>
              <th className="px-4 py-3 font-medium">IP / MAC</th>
              <th className="px-4 py-3 font-medium">Site</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((d) => {
              const isUsing = d.online && d.downloadBps + d.uploadBps >= 5000;
              const badgeClass = !d.online
                ? "bg-[#10231f]/8 text-[#3e524c]"
                : isUsing
                  ? "bg-[#e7f5ef] text-[#0f6e56]"
                  : "bg-amber-100 text-amber-800";
              return (
                <tr key={d.id} className="border-t border-[#10231f]/8">
                  <td className="px-4 py-3">
                    <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold " + badgeClass}>
                      <Wifi className="size-3" />
                      {!d.online ? "Offline" : isUsing ? "Anatumia" : "Idle (Hatumii)"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-[#10231f]">{d.voucherCode ?? "?"}</p>
                    <p className="text-xs text-[#3e524c]">{d.deviceModel}</p>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0f6e56]">
                    ? {formatSpeed(d.downloadBps)}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-amber-700">
                    ? {formatSpeed(d.uploadBps)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-medium text-[#10231f]">
                    {formatDistance(d.distanceMeters, d.signalDbm)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#3e524c]">
                    <div>{d.ipAddress}</div>
                    <div>{d.macAddress}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">{d.siteName}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
