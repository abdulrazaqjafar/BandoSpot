import { redirect } from "next/navigation";
import { PaymentPurpose, PaymentStatus, PayoutStatus } from "@prisma/client";
import { isPlatformAdmin, updateOrganizationSubscription, updatePayoutStatus } from "@/app/actions/admin";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function PlatformAdminPage() {
  const user = await requireUser();
  if (!(await isPlatformAdmin(user.email))) {
    redirect("/dashboard");
  }

  const [completedPayments, organizations, payouts] = await Promise.all([
    prisma.payment.findMany({
      where: { status: PaymentStatus.COMPLETED },
      orderBy: { createdAt: "desc" },
      include: { organization: { select: { name: true } }, site: { select: { name: true } } },
    }),
    prisma.organization.findMany({
      orderBy: { walletBalanceTzs: "desc" },
      select: {
        id: true,
        name: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        walletBalanceTzs: true,
        payoutMethod: true,
        payoutPhone: true,
        _count: { select: { sites: true, vouchers: true, deviceSessions: true } },
      },
    }),
    prisma.payoutRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: { organization: { select: { name: true } } },
    }),
  ]);

  const planPayments = completedPayments.filter((p) => p.purpose === PaymentPurpose.SAAS_SUBSCRIPTION);
  const voucherPayments = completedPayments.filter((p) => p.purpose === PaymentPurpose.VOUCHER_PURCHASE);

  const totalPlansTzs = planPayments.reduce((s, p) => s + p.amountTzs, 0);
  const totalVoucherGrossTzs = voucherPayments.reduce((s, p) => s + p.amountTzs, 0);
  const totalPlatformFeesTzs = voucherPayments.reduce(
    (s, p) => s + (p.platformFeeTzs ?? Math.round(p.amountTzs * 0.03)),
    0,
  );
  const totalOwnersNetTzs = voucherPayments.reduce(
    (s, p) => s + (p.netAmountTzs ?? Math.round(p.amountTzs * 0.97)),
    0,
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#10231f]">
          BandoSpot Platform Ledger (Super Admin)
        </h1>
        <p className="mt-1 text-sm text-[#10231f]/70">
          Mchanganuo kamili wa mapato ya Subscription Plans (100% yako), mauzo ya vocha za wamiliki, na maombi ya kutoa pesa.
        </p>
      </div>

      {/* Kadi za Kutenganisha Mapato */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#10231f] p-5 text-[#f4f1ea]">
          <p className="text-xs font-medium uppercase tracking-wider text-white/70">
            Mapato ya Plans (100% Yako)
          </p>
          <p className="mt-2 text-2xl font-bold text-[#e8a317]">
            TZS {totalPlansTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-white/70">{planPayments.length} malipo ya vifurushi</p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            Kamisheni ya Vocha (3% Yako)
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            TZS {totalPlatformFeesTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">
            Jumla ya BandoSpot: TZS {(totalPlansTzs + totalPlatformFeesTzs).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            Jumla ya Mauzo ya Vocha (Gross)
          </p>
          <p className="mt-2 text-2xl font-bold text-[#10231f]">
            TZS {totalVoucherGrossTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">{voucherPayments.length} miamala ya mtandaoni</p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            Hisa ya Wamiliki (97% Net)
          </p>
          <p className="mt-2 text-2xl font-bold text-[#10231f]">
            TZS {totalOwnersNetTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">Pesa za wamiliki wa Wi-Fi</p>
        </div>
      </div>

      {/* Maombi ya Kutoa Pesa (Payout Requests) */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">Maombi ya Kutoa Pesa (Payout Requests)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">Tarehe</th>
                <th className="py-3 pr-4">Mmiliki (Org)</th>
                <th className="py-3 pr-4">Njia & Namba</th>
                <th className="py-3 pr-4">Kiasi</th>
                <th className="py-3 pr-4">Hali</th>
                <th className="py-3 text-right">Hatua</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#10231f]/8">
              {payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#10231f]/60">
                    Hakuna maombi ya kutoa pesa kwa sasa.
                  </td>
                </tr>
              ) : (
                payouts.map((req) => (
                  <tr key={req.id}>
                    <td className="py-3 pr-4 text-[#10231f]/70">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4 font-medium">{req.organization.name}</td>
                    <td className="py-3 pr-4">
                      {req.payoutMethod} — <span className="font-mono">{req.payoutPhone}</span>
                    </td>
                    <td className="py-3 pr-4 font-bold">TZS {req.amountTzs.toLocaleString()}</td>
                    <td className="py-3 pr-4">{req.status}</td>
                    <td className="py-3 text-right">
                      {req.status === PayoutStatus.PENDING ? (
                        <form action={updatePayoutStatus} className="inline-flex items-center gap-2">
                          <input type="hidden" name="payoutId" value={req.id} />
                          <input
                            type="text"
                            name="reference"
                            placeholder="Ref ya muamala"
                            className="h-8 w-28 rounded border border-[#10231f]/20 px-2 text-xs"
                          />
                          <button
                            type="submit"
                            name="action"
                            value="PAID"
                            className="rounded bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800"
                          >
                            Mark Paid
                          </button>
                          <button
                            type="submit"
                            name="action"
                            value="REJECTED"
                            className="rounded bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </form>
                      ) : (
                        <span className="text-xs text-[#10231f]/60">{req.reference ?? "—"}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Salio la Kila Mmiliki */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">Salio la Kila Mmiliki (Organization Wallets)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">Kampuni / Mmiliki</th>
                <th className="py-3 pr-4">Plan</th>
                <th className="py-3 pr-4">Namba ya Malipo</th>
                <th className="py-3 text-right">Salio la Wallet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#10231f]/8">
              {organizations.map((org) => (
                <tr key={org.id}>
                  <td className="py-3 pr-4 font-medium">{org.name}</td>
                  <td className="py-3 pr-4">
                    {org.subscriptionPlan ?? "TRIAL"} ({org.subscriptionStatus})
                  </td>
                  <td className="py-3 pr-4">
                    {org.payoutPhone ? `${org.payoutMethod}: ${org.payoutPhone}` : "—"}
                  </td>
                  <td className="py-3 text-right font-bold text-[#0f6e56]">
                    TZS {org.walletBalanceTzs.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Usimamizi wa Mashirika / Wamiliki (Super Admin) */}
      <section className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#10231f]">
            Mashirika & Usajili wa Wamiliki ({organizations.length})
          </h2>
          <p className="text-xs text-[#10231f]/70">
            Washa, simamisha, au badilisha kifurushi cha mmiliki yeyote moja kwa moja.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
              <tr>
                <th className="px-3 py-2.5">Shirika</th>
                <th className="px-3 py-2.5">Sites / Vouchers</th>
                <th className="px-3 py-2.5">Wallet</th>
                <th className="px-3 py-2.5">Hali & Plan</th>
              </tr>
            </thead>
            <tbody>
              {organizations.map((org) => (
                <tr key={org.id} className="border-t border-[#10231f]/10">
                  <td className="px-3 py-3">
                    <p className="font-semibold text-[#10231f]">{org.name}</p>
                    <p className="font-mono text-xs text-[#3e524c]">{org.id}</p>
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-[#10231f]">
                    {org._count.sites} sites ? {org._count.vouchers} vouchers
                  </td>
                  <td className="px-3 py-3 font-mono text-xs font-semibold text-[#0f6e56]">
                    TZS {org.walletBalanceTzs.toLocaleString()}
                  </td>
                  <td className="px-3 py-3">
                    <form action={updateOrganizationSubscription} className="flex flex-wrap items-center gap-2">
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
                      <button
                        type="submit"
                        className="rounded-lg bg-[#10231f] px-3 py-1 text-xs font-semibold text-white hover:bg-[#1b3a34]"
                      >
                        Hifadhi
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
}