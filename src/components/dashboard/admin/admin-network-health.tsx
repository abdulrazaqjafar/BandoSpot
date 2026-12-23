import { AdminSection } from "@/components/dashboard/admin/admin-section";
import type { AdminConsoleData } from "@/lib/admin-console";
import type { UiCopy } from "@/lib/ui-copy";

export function AdminNetworkHealth({
  siteHealth,
  stuckPayments,
  copy,
  sectionTitle,
}: {
  siteHealth: AdminConsoleData["siteHealth"];
  stuckPayments: AdminConsoleData["stuckPayments"];
  copy: UiCopy["adminConsole"];
  sectionTitle: string;
}) {
  const n = copy.network;

  function statusLabel(status: (typeof siteHealth)[number]["status"]) {
    if (status === "online") return n.statusOnline;
    if (status === "idle") return n.statusIdle;
    return n.statusUnknown;
  }

  return (
    <AdminSection title={sectionTitle}>
      <h3 className="text-sm font-semibold text-[#10231f]">{n.sitesTitle}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
            <tr>
              <th className="px-3 py-2">{n.site}</th>
              <th className="px-3 py-2">{n.org}</th>
              <th className="px-3 py-2">{n.nas}</th>
              <th className="px-3 py-2">{n.online}</th>
              <th className="px-3 py-2">{n.lastSeen}</th>
              <th className="px-3 py-2">{n.status}</th>
            </tr>
          </thead>
          <tbody>
            {siteHealth.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-[#3e524c]">
                  {n.sitesEmpty}
                </td>
              </tr>
            ) : (
              siteHealth.map((s) => (
                <tr key={s.id} className="border-t border-[#10231f]/10">
                  <td className="px-3 py-2 font-medium">{s.siteName}</td>
                  <td className="px-3 py-2 text-xs">{s.organizationName}</td>
                  <td className="px-3 py-2 font-mono text-xs">{s.nasIdentifier}</td>
                  <td className="px-3 py-2 font-mono tabular-nums">{s.onlineDevices}</td>
                  <td className="px-3 py-2 font-mono text-xs text-[#3e524c]">
                    {s.lastSeenAt ? new Date(s.lastSeenAt).toLocaleString("en-GB") : "—"}
                  </td>
                  <td className="px-3 py-2 text-xs">{statusLabel(s.status)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <h3 className="mt-8 text-sm font-semibold text-[#10231f]">{n.paymentsTitle}</h3>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
            <tr>
              <th className="px-3 py-2">{n.paymentOrg}</th>
              <th className="px-3 py-2">{n.purpose}</th>
              <th className="px-3 py-2">{n.amount}</th>
              <th className="px-3 py-2">{n.phone}</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {stuckPayments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-[#3e524c]">
                  {n.paymentsEmpty}
                </td>
              </tr>
            ) : (
              stuckPayments.map((p) => (
                <tr key={p.id} className="border-t border-[#10231f]/10">
                  <td className="px-3 py-2">
                    <p className="font-medium">{p.organizationName}</p>
                    <p className="text-xs text-[#3e524c]">{p.siteName}</p>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">
                    {p.purpose}
                    <span className="block text-[10px] text-[#3e524c]">{p.paymentMode}</span>
                  </td>
                  <td className="px-3 py-2 font-mono tabular-nums font-semibold">
                    TZS {p.amountTzs.toLocaleString("en-US")}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs">{p.phone}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        p.status === "FAILED" ? "bg-[#f8e8e8] text-[#9b2c2c]" : "bg-[#fff4d6] text-[#6b4a12]"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </AdminSection>
  );
}