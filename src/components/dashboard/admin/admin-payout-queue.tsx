"use client";

import { useState, useTransition } from "react";
import { updatePayoutStatus } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { AdminSection } from "@/components/dashboard/admin/admin-section";
import type { AdminConsoleData } from "@/lib/admin-console";
import type { UiCopy } from "@/lib/ui-copy";

type PayoutRow = AdminConsoleData["pendingPayouts"][number];

type ConfirmState = { kind: "paid" | "reject"; row: PayoutRow; reference: string } | null;

export function AdminPayoutQueue({
  payouts,
  copy,
  sectionTitle,
}: {
  payouts: PayoutRow[];
  copy: UiCopy["adminConsole"];
  sectionTitle: string;
}) {
  const p = copy.payout;
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [refById, setRefById] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submitConfirm() {
    if (!confirm) return;
    const fd = new FormData();
    fd.set("payoutId", confirm.row.id);
    fd.set("action", confirm.kind === "paid" ? "PAID" : "REJECTED");
    if (confirm.kind === "paid") fd.set("reference", confirm.reference);
    startTransition(async () => {
      setError(null);
      try {
        await updatePayoutStatus(fd);
        setConfirm(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Action failed");
      }
    });
  }

  return (
    <AdminSection title={sectionTitle} description={p.hint}>
      {error ? <p className="mb-3 text-sm text-[#9b2c2c]">{error}</p> : null}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
            <tr>
              <th className="px-3 py-2.5">{p.org}</th>
              <th className="px-3 py-2.5">{p.amount}</th>
              <th className="px-3 py-2.5">{p.destination}</th>
              <th className="px-3 py-2.5">{p.requested}</th>
              <th className="px-3 py-2.5">{p.status}</th>
              <th className="px-3 py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {payouts.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-[#3e524c]">
                  {p.empty}
                </td>
              </tr>
            ) : (
              payouts.map((row) => (
                <tr key={row.id} className="border-t border-[#10231f]/10">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#10231f]">{row.organizationName}</p>
                    <p className="font-mono text-[10px] text-[#3e524c]">{row.paymentMode}</p>
                  </td>
                  <td className="px-3 py-3 font-mono font-semibold tabular-nums text-[#0f6e56]">
                    TZS {row.amountTzs.toLocaleString("en-US")}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs">
                    {row.payoutMethod} · {row.payoutPhone}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-[#3e524c]">
                    {new Date(row.createdAt).toLocaleString("en-GB")}
                  </td>
                  <td className="px-3 py-3">
                    <span className="rounded-full bg-[#fff4d6] px-2 py-0.5 text-xs font-semibold text-[#6b4a12]">
                      {row.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-2">
                      <input
                        type="text"
                        value={refById[row.id] ?? ""}
                        onChange={(e) => setRefById((m) => ({ ...m, [row.id]: e.target.value }))}
                        placeholder={p.refPlaceholder}
                        className="h-8 w-28 rounded-lg border border-[#10231f]/20 px-2 text-xs"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-8 bg-emerald-700 text-white hover:bg-emerald-800"
                        disabled={pending}
                        onClick={() =>
                          setConfirm({
                            kind: "paid",
                            row,
                            reference: refById[row.id]?.trim() ?? "",
                          })
                        }
                      >
                        {p.markPaid}
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="h-8 text-[#9b2c2c] hover:bg-[#f8e8e8]"
                        disabled={pending}
                        onClick={() =>
                          setConfirm({ kind: "reject", row, reference: refById[row.id]?.trim() ?? "" })
                        }
                      >
                        {p.rejectRefund}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {confirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <p className="text-sm font-medium text-[#10231f]">
              {confirm.kind === "paid"
                ? p.confirmPaid(confirm.row.organizationName, confirm.row.amountTzs.toLocaleString("en-US"))
                : p.confirmReject(confirm.row.organizationName, confirm.row.amountTzs.toLocaleString("en-US"))}
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirm(null)} disabled={pending}>
                {p.cancel}
              </Button>
              <Button
                type="button"
                disabled={pending || (confirm.kind === "paid" && !confirm.reference)}
                onClick={submitConfirm}
              >
                {p.confirm}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </AdminSection>
  );
}