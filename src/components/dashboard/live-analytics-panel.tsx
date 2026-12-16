"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { Activity, ArrowDown, ArrowUp, Clock, HardDrive, MapPin, UserX, Wifi } from "lucide-react";

export type LiveDeviceItem = {
  id: string;
  macAddress: string;
  ipAddress: string;
  deviceModel: string;
  osName: string;
  siteName: string;
  voucherCode: string | null;
  packageName?: string | null;
  expiresAt?: string | null;
  online: boolean;
  downloadBps: number;
  uploadBps: number;
  lastBytesIn?: number | string;
  lastBytesOut?: number | string;
  signalDbm: number | null;
  distanceMeters: number | null;
  lastSeenAt: string;
};

const SEP = " \u00B7 ";
const DOWN_ARROW = "\u2193 ";
const UP_ARROW = "\u2191 ";
const EM_DASH = "\u2014";

function formatSpeed(bps: number): string {
  if (!bps || bps < 1000) return Math.max(0, Math.round(bps)) + " bps";
  if (bps < 1000000) return (bps / 1000).toFixed(0) + " Kbps";
  return (bps / 1000000).toFixed(2) + " Mbps";
}

function formatBytes(raw?: number | string): string {
  const n = Number(raw ?? 0);
  if (!Number.isFinite(n) || n <= 0) return "0 MB";
  if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
  if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
  return (n / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function formatRemaining(expiresAt?: string | null, online?: boolean): string {
  if (!expiresAt) return online ? "Inasubiri muda" : EM_DASH;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) return "Imeisha";
  const totalMins = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMins / 1440);
  const hours = Math.floor((totalMins % 1440) / 60);
  const mins = totalMins % 60;
  if (days > 0) return days + "d " + hours + "h";
  if (hours > 0) return hours + "h " + mins + "m";
  return Math.max(1, mins) + "m";
}

function signalQuality(dbm: number | null): string {
  if (dbm === null) return "";
  if (dbm >= -55) return "Karibu";
  if (dbm >= -67) return "Wastani";
  if (dbm >= -75) return "Mbali";
  return "Dhaifu";
}

function formatDistance(meters: number | null, signalDbm: number | null): string {
  if (meters === null && signalDbm === null) return EM_DASH;
  const distText = meters !== null ? "~" + meters + "m" : "";
  const sigText = signalDbm !== null ? signalDbm + " dBm" : "";
  const qual = signalQuality(signalDbm);
  const right = [sigText, qual].filter(Boolean).join(SEP);
  return [distText, right].filter(Boolean).join(SEP);
}

export function LiveAnalyticsPanel({
  initialItems,
  compact = false,
}: {
  initialItems: LiveDeviceItem[];
  compact?: boolean;
}) {
  const locale = useLocale();
  const isSw = locale === "sw";
  const [items, setItems] = useState<LiveDeviceItem[]>(initialItems);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  const refreshNow = async () => {
    try {
      const res = await fetch("/api/dashboard/live-devices", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { items?: LiveDeviceItem[] };
      if (Array.isArray(data.items)) setItems(data.items);
    } catch {
      // ignore transient errors
    }
  };

  useEffect(() => {
    refreshNow();
    const timer = setInterval(refreshNow, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleRevoke = async (sessionId: string) => {
    setRevokingId(sessionId);
    try {
      const res = await fetch("/api/dashboard/live-devices/" + encodeURIComponent(sessionId) + "/revoke", {
        method: "POST",
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((row) =>
            row.id === sessionId ? { ...row, online: false, downloadBps: 0, uploadBps: 0, expiresAt: new Date().toISOString() } : row,
          ),
        );
      }
    } finally {
      setRevokingId(null);
    }
  };

  const onlineItems = items.filter((i) => i.online);
  const activeStreamingCount = onlineItems.filter((i) => i.downloadBps + i.uploadBps >= 5000).length;
  const totalDownBps = onlineItems.reduce((acc, i) => acc + (i.downloadBps || 0), 0);
  const totalUpBps = onlineItems.reduce((acc, i) => acc + (i.uploadBps || 0), 0);
  const visible = compact ? onlineItems.slice(0, 8) : items;

  if (visible.length === 0) {
    return (
      <div className="panel p-5 text-sm text-[#3e524c]">
        Hakuna mtumiaji aliye online kwa sasa. Takwimu za live speed na umbali zitaonekana hapa mara tu mteja atakapounganishwa.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="panel p-3 sm:p-4">
          <p className="text-xs text-[#3e524c]">{isSw ? "Wanatumia Sasa" : "Active now"}</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#10231f] sm:text-xl">
            {activeStreamingCount} / {onlineItems.length}
          </p>
        </div>
        <div className="panel p-3 sm:p-4">
          <p className="text-xs text-[#3e524c]">{isSw ? "Jumla Download" : "Total download"}</p>
          <p className="mt-1 font-mono text-lg font-bold text-[#0f6e56] sm:text-xl">
            {DOWN_ARROW}{formatSpeed(totalDownBps)}
          </p>
        </div>
        <div className="panel p-3 sm:p-4">
          <p className="text-xs text-[#3e524c]">{isSw ? "Jumla Upload" : "Total upload"}</p>
          <p className="mt-1 font-mono text-lg font-bold text-amber-700 sm:text-xl">
            {UP_ARROW}{formatSpeed(totalUpBps)}
          </p>
        </div>
      </div>

      <div className="grid gap-3 md:hidden">
        {visible.map((d) => {
          const isUsing = d.online && d.downloadBps + d.uploadBps >= 5000;
          const badgeClass = !d.online
            ? "bg-[#10231f]/8 text-[#3e524c]"
            : isUsing
              ? "bg-[#e7f5ef] text-[#0f6e56]"
              : "bg-amber-100 text-amber-800";
          const totalBytes = Number(d.lastBytesIn ?? 0) + Number(d.lastBytesOut ?? 0);
          return (
            <article key={d.id} className="panel p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#10231f]">
                    {d.voucherCode ?? d.deviceModel}{d.packageName ? " (" + d.packageName + ")" : ""}
                  </p>
                  <p className="truncate font-mono text-xs text-[#3e524c]">
                    {d.deviceModel}{SEP}{d.siteName}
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
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#10231f]/8 pt-2 text-[11px] text-[#3e524c]">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Clock className="size-3 text-[#0f6e56]" /> Muda: {formatRemaining(d.expiresAt, d.online)}
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <HardDrive className="size-3" /> {formatBytes(totalBytes)}
                </span>
              </div>
              {d.online && (
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    disabled={revokingId === d.id}
                    onClick={() => handleRevoke(d.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <UserX className="size-3.5" />
                    {revokingId === d.id ? "Inatoa..." : "Ondoa Access"}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>

      <div className="panel hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f7f4ee] text-[#3e524c]">
            <tr>
              <th className="px-4 py-3 font-medium">{isSw ? "Hali" : "Status"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Vocha / Bendi" : "Voucher / Band"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Upakuaji (Download)" : "Download"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Upakiaji (Upload)" : "Upload"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Muda Uliosalia" : "Time remaining"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Umbali & Mawimbi" : "Distance & Signal"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Data iliyotumika" : "Data used"}</th>
              <th className="px-4 py-3 font-medium">{isSw ? "Kitendo" : "Action"}</th>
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
              const totalBytes = Number(d.lastBytesIn ?? 0) + Number(d.lastBytesOut ?? 0);
              return (
                <tr key={d.id} className="border-t border-[#10231f]/8">
                  <td className="px-4 py-3">
                    <span className={"inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold " + badgeClass}>
                      <Wifi className="size-3" />
                      {!d.online ? "Offline" : isUsing ? "Anatumia" : "Idle (Hatumii)"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono font-semibold text-[#10231f]">
                      {d.voucherCode ?? EM_DASH}{d.packageName ? " (" + d.packageName + ")" : ""}
                    </p>
                    <p className="text-xs text-[#3e524c]">{d.deviceModel}{SEP}{d.siteName}</p>
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0f6e56]">
                    {DOWN_ARROW}{formatSpeed(d.downloadBps)}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-amber-700">
                    {UP_ARROW}{formatSpeed(d.uploadBps)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#10231f]">
                    {formatRemaining(d.expiresAt, d.online)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-medium text-[#10231f]">
                    {formatDistance(d.distanceMeters, d.signalDbm)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[#10231f]">
                    {formatBytes(totalBytes)}
                  </td>
                  <td className="px-4 py-3">
                    {d.online ? (
                      <button
                        type="button"
                        disabled={revokingId === d.id}
                        onClick={() => handleRevoke(d.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        <UserX className="size-3.5" />
                        {revokingId === d.id ? "Inatoa..." : "Ondoa Access"}
                      </button>
                    ) : (
                      <span className="text-xs text-[#3e524c]">{EM_DASH}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
