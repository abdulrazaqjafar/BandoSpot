"use client";

import { useMemo, useState } from "react";
import {
  extendTenantAccess,
  toggleTenantSuspended,
  updateOrganizationSubscription,
} from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { AdminSection } from "@/components/dashboard/admin/admin-section";
import type { AdminConsoleData } from "@/lib/admin-console";
import type { UiCopy } from "@/lib/ui-copy";

type Org = AdminConsoleData["organizations"][number];

function isSuspended(status: string) {
  return status === "EXPIRED" || status === "CANCELLED";
}

export function AdminTenantsPanel({
  organizations,
  copy,
  sectionTitle,
}: {
  organizations: Org[];
  copy: UiCopy["adminConsole"];
  sectionTitle: string;
}) {
  const t = copy.tenants;
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [modeFilter, setModeFilter] = useState("ALL");
  const [detailOrg, setDetailOrg] = useState<Org | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return organizations.filter((org) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "SUSPENDED"
          ? isSuspended(org.subscriptionStatus)
          : org.subscriptionStatus === statusFilter);
      const matchesMode = modeFilter === "ALL" || org.paymentMode === modeFilter;
      const matchesQuery =
        !q ||
        org.name.toLowerCase().includes(q) ||
        org.id.toLowerCase().includes(q) ||
        (org.payoutPhone ?? "").toLowerCase().includes(q);
      return matchesStatus && matchesMode && matchesQuery;
    });
  }, [organizations, query, statusFilter, modeFilter]);

  return (
    <AdminSection title={`${sectionTitle} (${filtered.length})`}>
      <div className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.search}
          className="h-9 min-w-[200px] flex-1 rounded-lg border border-[#10231f]/20 px-3 text-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#10231f]/20 px-2 text-xs"
        >
          <option value="ALL">{t.statusAll}</option>
          <option value="ACTIVE">{t.active}</option>
          <option value="TRIAL">{t.trial}</option>
          <option value="SUSPENDED">{t.suspended}</option>
          <option value="EXPIRED">{t.expired}</option>
          <option value="CANCELLED">{t.cancelled}</option>
        </select>
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="h-9 rounded-lg border border-[#10231f]/20 px-2 text-xs"
        >
          <option value="ALL">{t.modeAll}</option>
          <option value="PLATFORM">{t.platform}</option>
          <option value="CUSTOM_SNIPPE">{t.custom}</option>
        </select>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
            <tr>
              <th className="px-3 py-2.5">Organization</th>
              <th className="px-3 py-2.5">Mode</th>
              <th className="px-3 py-2.5">{t.sitesVouchers}</th>
              <th className="px-3 py-2.5">{t.wallet}</th>
              <th className="px-3 py-2.5">Plan & status</th>
              <th className="px-3 py-2.5">Quick actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-[#3e524c]">
                  {t.noMatch}
                </td>
              </tr>
            ) : (
              filtered.map((org) => (
                <tr key={org.id} className="border-t border-[#10231f]/10 align-top">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#10231f]">{org.name}</p>
                    <p className="font-mono text-[10px] text-[#3e524c]">{org.id}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">{org.paymentMode}</td>
                  <td className="px-3 py-3 font-mono text-xs tabular-nums">
                    {org.sitesCount} / {org.vouchersCount} / {org.sessionsCount}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs font-semibold tabular-nums text-[#0f6e56]">
                    TZS {org.walletBalanceTzs.toLocaleString("en-US")}
                  </td>
                  <td className="px-3 py-3">
                    <form action={updateOrganizationSubscription} className="flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="organizationId" value={org.id} />
                      <select
                        name="subscriptionStatus"
                        defaultValue={org.subscriptionStatus}
                        className="rounded border border-[#10231f]/20 px-1.5 py-1 text-xs"
                      >
                        <option value="TRIAL">TRIAL</option>
                        <option value="ACTIVE">ACTIVE</option>
                        <option value="EXPIRED">EXPIRED</option>
                        <option value="CANCELLED">CANCELLED</option>
                      </select>
                      <select
                        name="subscriptionPlan"
                        defaultValue={org.subscriptionPlan ?? ""}
                        className="rounded border border-[#10231f]/20 px-1.5 py-1 text-xs"
                      >
                        <option value="">—</option>
                        <option value="NGORONGORO">NGORONGORO</option>
                        <option value="SERENGETI">SERENGETI</option>
                        <option value="MIKUMI">MIKUMI</option>
                        <option value="KILIMANJARO">KILIMANJARO</option>
                      </select>
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          name="subscriptionUnlimited"
                          defaultChecked={org.subscriptionUnlimited}
                        />
                        {t.unlimited}
                      </label>
                      <Button type="submit" variant="secondary" className="h-7 px-2 text-xs">
                        {t.savePlan}
                      </Button>
                    </form>
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-col gap-1.5">
                      <form action={extendTenantAccess}>
                        <input type="hidden" name="organizationId" value={org.id} />
                        <input type="hidden" name="days" value="30" />
                        <Button type="submit" variant="secondary" className="h-7 w-full text-xs">
                          {t.extend30}
                        </Button>
                      </form>
                      <form action={toggleTenantSuspended}>
                        <input type="hidden" name="organizationId" value={org.id} />
                        <input
                          type="hidden"
                          name="suspend"
                          value={isSuspended(org.subscriptionStatus) ? "false" : "true"}
                        />
                        <Button type="submit" variant="secondary" className="h-7 w-full text-xs">
                          {isSuspended(org.subscriptionStatus) ? t.activate : t.suspend}
                        </Button>
                      </form>
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-7 text-xs"
                        onClick={() => setDetailOrg(org)}
                      >
                        {t.viewSites}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {detailOrg ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <input type="button" className="sr-only" aria-hidden onClick={() => setDetailOrg(null)} />
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold text-[#10231f]">{detailOrg.name}</h3>
            <p className="mt-1 text-sm text-[#3e524c]">
              Wallet:{" "}
              <span className="font-mono tabular-nums font-semibold text-[#0f6e56]">
                TZS {detailOrg.walletBalanceTzs.toLocaleString("en-US")}
              </span>
            </p>
            <ul className="mt-4 space-y-2 text-sm">
              {detailOrg.sites.length === 0 ? (
                <li className="text-[#3e524c]">No sites</li>
              ) : (
                detailOrg.sites.map((s) => (
                  <li key={s.id} className="rounded-lg border border-[#10231f]/10 px-3 py-2">
                    <p className="font-medium">{s.name}</p>
                    <p className="font-mono text-xs text-[#3e524c]">{s.nasIdentifier}</p>
                    <p className="text-xs text-[#3e524c]">
                      {s.onlineDevices} online ·{" "}
                      {s.lastSeenAt ? new Date(s.lastSeenAt).toLocaleString("en-GB") : "—"}
                    </p>
                  </li>
                ))
              )}
            </ul>
            <Button type="button" className="mt-4" variant="secondary" onClick={() => setDetailOrg(null)}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </AdminSection>
  );
}