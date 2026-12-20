"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, Plus, Printer, Search, Ticket, X } from "lucide-react";
import { useLocale } from "@/components/locale-provider";
import { GenerateVouchersForm } from "@/components/vouchers/generate-vouchers-form";
import { ui } from "@/lib/ui-copy";

function voucherCopy(locale: "en" | "sw", dash: ReturnType<typeof ui>["dash"], forms: ReturnType<typeof ui>["forms"]) {
  const isSw = locale === "sw";
  return {
    readySell: isSw ? "Tayari kuuzwa" : "Ready to sell",
    unusedStock: isSw ? "Akiba isiyotumika" : "Unused stock",
    activeCodes: isSw ? "Namba zinazoendelea" : "Active codes",
    running: isSw ? "Zinatumika sasa" : "Currently running",
    expired: isSw ? "Zimeisha" : "Expired",
    completed: isSw ? "Vikao vilivyokamilika" : "Completed sessions",
    codesTitle: isSw ? "Namba za vocha" : "Voucher codes",
    codesHint: isSw
      ? "Tafuta namba, angalia hali, au nakili vocha moja kwa moja."
      : "Search codes, check status, or copy a voucher.",
    searchPlaceholder: isSw ? "Tafuta namba..." : "Search code...",
    noMatch: isSw ? "Hakuna vocha zinazolingana na vichujio." : "No vouchers match the selected filters.",
    codeCol: isSw ? "Namba" : "Code",
    packageCol: forms.package,
    channelCol: isSw ? "Njia" : "Channel",
    statusCol: dash.status,
    expiresCol: isSw ? "Inaisha" : "Expires",
    copyCol: isSw ? "Nakili" : "Copy",
    copied: isSw ? "Imenakiliwa" : "Copied",
    printHint: isSw ? "Karatasi za vocha za A4 na thermal." : "Printable A4 and thermal voucher sheets.",
    allStatus: isSw ? "Hali zote" : "All status",
  };
}

export type VoucherSiteOption = {
  id: string;
  name: string;
  location: string;
  packages: { id: string; name: string; priceTzs: number; durationMins: number }[];
};

export type VoucherBatchItem = {
  batchId: string;
  count: number;
  packageName: string;
  priceLabel: string;
  siteName: string;
  cashierName: string;
  createdLabel: string;
};

export type VoucherCodeRow = {
  id: string;
  code: string;
  status: string;
  soldVia: string;
  packageName: string;
  priceTzs: number;
  siteId: string;
  siteName: string;
  activatedLabel: string;
  expiresLabel: string;
};

const MULT = "\u00D7";
const SEP = " \u00B7 ";
const EM_DASH = "\u2014";

export function VouchersCatalogView({
  sites,
  batches,
  vouchers,
  counts,
  disabled,
  owner,
  copy,
}: {
  sites: VoucherSiteOption[];
  batches: VoucherBatchItem[];
  vouchers: VoucherCodeRow[];
  counts: { unused: number; active: number; expired: number };
  disabled: boolean;
  owner: boolean;
  copy: {
    subtitle: string;
    noPackagesLink: string;
    addPackage: string;
    askOwner: string;
    cashBatches: string;
    noCashVouchers: string;
    cash: string;
    print: string;
  };
}) {
  const locale = useLocale();
  const dash = ui(locale).dash;
  const forms = ui(locale).forms;
  const vc = voucherCopy(locale, dash, forms);
  const [showGenerator, setShowGenerator] = useState(true);
  const [siteFilter, setSiteFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const filteredVouchers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vouchers.filter((v) => {
      const matchesSite = siteFilter === "ALL" || v.siteId === siteFilter;
      const matchesStatus = statusFilter === "ALL" || v.status === statusFilter;
      const matchesQuery =
        !q || v.code.toLowerCase().includes(q) || v.packageName.toLowerCase().includes(q);
      return matchesSite && matchesStatus && matchesQuery;
    });
  }, [vouchers, siteFilter, statusFilter, query]);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode((cur) => (cur === code ? null : cur)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header bar: HOTSPOT / Vouchers + Generate toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="page-eyebrow">BandoSpot</p>
          <h1 className="page-title">{dash.vouchersTitle}</h1>
          <p className="page-desc">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowGenerator((v) => !v)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0f6e56] px-4 text-sm font-semibold text-white transition hover:bg-[#0c5a47] disabled:opacity-50"
        >
          {showGenerator ? <X className="size-4" /> : <Plus className="size-4" />}
          {showGenerator ? forms.closeGenerator : forms.generate}
        </button>
      </div>

      {/* 3 Stock Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
            {vc.readySell}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#0f6e56]">{counts.unused}</p>
          <p className="mt-0.5 text-xs text-[#3e524c]">{vc.unusedStock}</p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
            {vc.activeCodes}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#10231f]">{counts.active}</p>
          <p className="mt-0.5 text-xs text-[#3e524c]">{vc.running}</p>
        </div>
        <div className="panel p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#3e524c]">
            {vc.expired}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#3e524c]">{counts.expired}</p>
          <p className="mt-0.5 text-xs text-[#3e524c]">{vc.completed}</p>
        </div>
      </div>

      {/* Collapsible Voucher Generator */}
      {showGenerator && (
        <div className="grid gap-4 md:grid-cols-2">
          {sites.map((site) => (
            <section key={site.id} className="panel border-[#0f6e56]/30 p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-[#10231f]">{site.name}</h2>
                  <p className="text-xs text-[#3e524c]">{site.location}</p>
                </div>
                <Ticket className="size-4 text-[#0f6e56]" />
              </div>
              {site.packages.length === 0 ? (
                <p className="text-sm text-[#243833]">
                  {owner ? (
                    <>
                      {copy.noPackagesLink}{" "}
                      <Link href="/dashboard/packages" className="font-medium text-[#0f6e56]">
                        {copy.addPackage}
                      </Link>
                    </>
                  ) : (
                    copy.askOwner
                  )}
                </p>
              ) : (
                <GenerateVouchersForm packages={site.packages} disabled={disabled} />
              )}
            </section>
          ))}
        </div>
      )}

      {/* Voucher Codes Table */}
      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#10231f]/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-[#10231f]">
              {vc.codesTitle} ({filteredVouchers.length})
            </h2>
            <p className="text-xs text-[#3e524c]">{vc.codesHint}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-[#3e524c]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={vc.searchPlaceholder}
                className="h-9 rounded-xl border border-[#10231f]/15 bg-white pr-3 pl-8 text-xs text-[#10231f]"
              />
            </div>
            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              className="h-9 rounded-xl border border-[#10231f]/15 bg-white px-2.5 text-xs text-[#10231f]"
            >
              <option value="ALL">{dash.allSites}</option>
              {sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-[#10231f]/15 bg-white px-2.5 text-xs text-[#10231f]"
            >
              <option value="ALL">{vc.allStatus}</option>
              <option value="UNUSED">UNUSED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="EXPIRED">EXPIRED</option>
              <option value="PENDING">PENDING</option>
            </select>
          </div>
        </div>

        {filteredVouchers.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#3e524c]">
            {vc.noMatch}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#10231f]/10 bg-[#faf9f6] text-xs font-semibold text-[#3e524c]">
                <tr>
                  <th className="px-5 py-3">{vc.codeCol}</th>
                  <th className="px-4 py-3">{vc.packageCol}</th>
                  <th className="px-4 py-3">{dash.site}</th>
                  <th className="px-4 py-3">{vc.channelCol}</th>
                  <th className="px-4 py-3">{vc.statusCol}</th>
                  <th className="px-4 py-3">{vc.expiresCol}</th>
                  <th className="px-5 py-3 text-right">{vc.copyCol}</th>
                </tr>
              </thead>
              <tbody>
                {filteredVouchers.map((v) => {
                  const badgeClass =
                    v.status === "ACTIVE"
                      ? "bg-[#0f6e56] text-white"
                      : v.status === "UNUSED"
                        ? "bg-[#e7f5ef] text-[#0c5a47]"
                        : "bg-[#10231f]/10 text-[#3e524c]";
                  return (
                    <tr key={v.id} className="border-t border-[#10231f]/8 hover:bg-[#faf9f6]/60">
                      <td className="px-5 py-3 font-mono text-xs font-bold tracking-wider text-[#10231f]">
                        {v.code}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#10231f]">
                        <span className="font-semibold">{v.packageName}</span>
                        <span className="text-[#3e524c]">{SEP}{v.priceTzs.toLocaleString()} TZS</span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#3e524c]">{v.siteName}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#3e524c]">{v.soldVia}</td>
                      <td className="px-4 py-3">
                        <span className={"inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold " + badgeClass}>
                          {v.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[#3e524c]">
                        {v.expiresLabel || EM_DASH}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleCopy(v.code)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#10231f]/15 bg-white px-2.5 text-xs font-medium text-[#10231f] hover:bg-[#f7f4ee]"
                        >
                          {copiedCode === v.code ? (
                            <>
                              <Check className="size-3.5 text-[#0f6e56]" /> {vc.copied}
                            </>
                          ) : (
                            <>
                              <Copy className="size-3.5" /> {vc.copyCol}
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Cash Batches Section */}
      <section className="panel overflow-hidden">
        <div className="border-b border-[#10231f]/10 px-5 py-4">
          <h2 className="text-base font-bold text-[#10231f]">{copy.cashBatches}</h2>
          <p className="text-xs text-[#3e524c]">
            {vc.printHint}
          </p>
        </div>
        {batches.length === 0 ? (
          <p className="px-5 py-6 text-sm text-[#3e524c]">{copy.noCashVouchers}</p>
        ) : (
          <div className="divide-y divide-[#10231f]/10">
            {batches.slice(0, 20).map((batch) => (
              <div key={batch.batchId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-[#10231f]">
                    {batch.count} {MULT} {batch.packageName}{SEP}{batch.priceLabel}
                  </p>
                  <p className="text-xs text-[#3e524c]">
                    {batch.siteName}{SEP}{copy.cash}{SEP}{batch.cashierName}
                    {batch.createdLabel ? SEP + batch.createdLabel : ""}
                  </p>
                </div>
                <Link
                  href={"/dashboard/vouchers/print?batch=" + encodeURIComponent(batch.batchId)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f6e56] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0c5a47]"
                >
                  <Printer className="size-3.5" /> {copy.print}
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
