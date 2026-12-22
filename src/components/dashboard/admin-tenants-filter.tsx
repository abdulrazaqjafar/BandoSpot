"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/components/locale-provider";

export type AdminOrgItem = {
  id: string;
  name: string;
  subscriptionPlan: string | null;
  subscriptionStatus: string;
  subscriptionUnlimited: boolean;
  walletBalanceTzs: number;
  payoutMethod: string | null;
  payoutPhone: string | null;
  sitesCount: number;
  vouchersCount: number;
  sessionsCount: number;
};

export function AdminTenantsFilter({
  organizations,
  onUpdateSubscription,
}: {
  organizations: AdminOrgItem[];
  onUpdateSubscription: (formData: FormData) => void | Promise<void>;
}) {
  const locale = useLocale();
  const isSw = locale === "sw";
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [planFilter, setPlanFilter] = useState("ALL");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return organizations.filter((org) => {
      const matchesStatus = statusFilter === "ALL" || org.subscriptionStatus === statusFilter;
      const matchesPlan =
        planFilter === "ALL" ||
        (planFilter === "NONE" ? !org.subscriptionPlan : org.subscriptionPlan === planFilter);
      const matchesQuery =
        !q ||
        org.name.toLowerCase().includes(q) ||
        org.id.toLowerCase().includes(q) ||
        (org.payoutPhone ?? "").toLowerCase().includes(q);
      return matchesStatus && matchesPlan && matchesQuery;
    });
  }, [organizations, query, statusFilter, planFilter]);

  return (
    <section className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-[#10231f]">
            Mashirika & Usajili wa Wamiliki ({filtered.length} / {organizations.length})
          </h2>
          <p className="text-xs text-[#10231f]/70">
            Chuja kwa hali, kifurushi, au jina na usasishe usajili wa mmiliki moja kwa moja.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={isSw ? "Tafuta jina, ID, simu..." : "Search name, ID, phone..."}
            className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-3 text-xs text-[#10231f]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-xs text-[#10231f]"
          >
            <option value="ALL">{isSw ? "Hali Zote" : "All Statuses"}</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="TRIAL">TRIAL</option>
            <option value="EXPIRED">EXPIRED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
          <select
            value={planFilter}
            onChange={(e) => setPlanFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#10231f]/20 bg-white px-2.5 text-xs text-[#10231f]"
          >
            <option value="ALL">{isSw ? "Mipango Yote" : "All Plans"}</option>
            <option value="NGORONGORO">NGORONGORO</option>
            <option value="SERENGETI">SERENGETI</option>
            <option value="MIKUMI">MIKUMI</option>
            <option value="KILIMANJARO">KILIMANJARO</option>
            <option value="NONE">No Plan</option>
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
            <tr>
              <th className="px-3 py-2.5">{isSw ? "Shirika" : "Organization"}</th>
              <th className="px-3 py-2.5">Sites / Vouchers / Devices</th>
              <th className="px-3 py-2.5">Wallet</th>
              <th className="px-3 py-2.5">{isSw ? "Hali & Mpango" : "Status & Plan"}</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-6 text-center text-xs text-[#3e524c]">
                  Hakuna shirika linalolingana na chujio ulilochagua.
                </td>
              </tr>
            ) : (
              filtered.map((org) => (
                <tr key={org.id} className="border-t border-[#10231f]/10">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#10231f]">{org.name}</p>
                    <p className="font-mono text-xs text-[#3e524c]">{org.id}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-[#10231f]">
                    {org.sitesCount} sites ? {org.vouchersCount} vouchers ? {org.sessionsCount} sessions
                  </td>
                  <td className="px-3 py-3 font-mono text-xs font-semibold text-[#0f6e56]">
                    TZS {org.walletBalanceTzs.toLocaleString()}
                  </td>
                  <td className="px-3 py-3">
                    <form action={onUpdateSubscription} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="organizationId" value={org.id} />
                      <select
                        name="subscriptionStatus"
                        defaultValue={org.subscriptionStatus}
                        className="rounded-lg border border-[#10231f]/20 bg-white px-2 py-1 text-xs"
                      >
                        <option value="TRIAL">TRIAL</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="EXPIRED">EXPIRED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                      <select
                        name="subscriptionPlan"
                        defaultValue={org.subscriptionPlan ?? ""}
                        className="rounded-lg border border-[#10231f]/20 bg-white px-2 py-1 text-xs"
                      >
                        <option value="">No Plan</option>
                        <option value="NGORONGORO">NGORONGORO</option>
                        <option value="SERENGETI">SERENGETI</option>
                        <option value="MIKUMI">MIKUMI</option>
                        <option value="KILIMANJARO">KILIMANJARO</option>
                      </select>
                      <label className="flex items-center gap-1 text-xs text-[#10231f]">
                        <input
                          type="checkbox"
                          name="subscriptionUnlimited"
                          defaultChecked={org.subscriptionUnlimited}
                        />
                        {isSw ? "Bila kikomo" : "Unlimited"}
                      </label>
                      <button
                        type="submit"
                        className="rounded-lg bg-[#10231f] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1b3a34]"
                      >
                        Hifadhi
                      </button>
                    </form>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
