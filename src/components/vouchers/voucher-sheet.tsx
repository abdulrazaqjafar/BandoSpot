"use client";

import Link from "next/link";
import { ArrowLeft, Printer, Wifi } from "lucide-react";

const SEP = " \u00B7 ";

function formatHoursLabel(durationMins?: number): string {
  if (!durationMins || durationMins <= 0) return "";
  if (durationMins < 60) return durationMins + " Mins";
  const hrs = Math.round((durationMins / 60) * 10) / 10;
  return hrs + (hrs === 1 ? " Hour" : " Hours");
}

export function VoucherSheet({
  brandName = "BandoSpot",
  siteName,
  packageName,
  priceTzs,
  durationMins,
  batchId,
  codes,
  backHref = "/dashboard/vouchers",
}: {
  brandName?: string;
  siteName: string;
  packageName: string;
  priceTzs: number;
  durationMins?: number;
  batchId?: string;
  codes: string[];
  backHref?: string;
}) {
  const durationText = formatHoursLabel(durationMins);
  const shortBatch = batchId ? "batch_" + batchId.slice(0, 6) : "";

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Print Controls (hidden when printing) */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-[#10231f]/10 pb-4">
        <div>
          <Link
            href={backHref}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#3e524c] hover:text-[#0f6e56]"
          >
            <ArrowLeft className="size-3.5" /> Back
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#10231f]">Print vouchers</h1>
          <p className="mt-1 text-xs text-[#3e524c]">
            A4 cut-sheet / thermal-friendly cards for {siteName}
            {shortBatch ? SEP + "Batch " + shortBatch : ""}
            {SEP}{codes.length} {codes.length === 1 ? "card" : "cards"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0f6e56] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0c5a47]"
        >
          <Printer className="size-4" /> Print
        </button>
      </div>

      {/* 4-Column Cut-Sheet Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-4 print:gap-2.5">
        {codes.map((code) => (
          <article
            key={code}
            className="flex flex-col justify-between rounded-2xl border border-[#10231f]/20 bg-white p-3.5 shadow-[0_1px_2px_rgba(16,35,31,0.04)] break-inside-avoid print:rounded-xl print:border-[#10231f]/35 print:p-2.5 print:shadow-none"
          >
            {/* Top Brand & Site Header */}
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-[#10231f]/10">
                <img
                  src="/images/bandospot-icon.png"
                  alt={brandName}
                  className="h-5 w-5 object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold leading-tight text-[#10231f]">{brandName}</p>
                <p className="truncate text-[10px] text-[#3e524c]">{siteName}</p>
              </div>
            </div>

            {/* Price, Duration & Package Name */}
            <div className="my-2.5 text-center">
              <p className="text-xs font-bold text-[#10231f]">
                {priceTzs.toLocaleString()}/=
                {durationText ? SEP + durationText : ""}
              </p>
              <p className="truncate text-[10px] font-medium text-[#3e524c]">{packageName}</p>
            </div>

            {/* Voucher Code Box */}
            <div className="rounded-xl border border-dashed border-[#10231f]/25 bg-[#f7f4ee] px-2.5 py-2 text-center">
              <p className="text-[9px] font-semibold uppercase tracking-widest text-[#3e524c]">
                Voucher Code
              </p>
              <p className="mt-0.5 font-mono text-base font-extrabold tracking-[0.18em] text-[#10231f]">
                {code}
              </p>
            </div>

            {/* Footer Instruction */}
            <p className="mt-2.5 text-center text-[9.5px] leading-snug text-[#3e524c]">
              Connect to Wi-Fi, open login page & enter this code.
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
