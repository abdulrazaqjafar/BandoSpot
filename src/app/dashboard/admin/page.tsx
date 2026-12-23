import { redirect } from "next/navigation";
import { PaymentMode, PaymentPurpose, PaymentStatus, PayoutStatus } from "@prisma/client";
import { isPlatformAdmin, updateOrganizationSubscription, updatePayoutStatus } from "@/app/actions/admin";
import { AdminTenantsFilter, type AdminOrgItem } from "@/components/dashboard/admin-tenants-filter";
import { requireUser } from "@/lib/auth";
import { getLocale } from "@/lib/locale";
import { platformFeeTzs } from "@/lib/platform-fee";
import { prisma } from "@/lib/prisma";
import { ui } from "@/lib/ui-copy";

export default async function PlatformAdminPage() {
  const user = await requireUser();
  const locale = await getLocale();
  const isSw = locale === "sw";
  const ledger = ui(locale).adminLedger;
  if (!(await isPlatformAdmin(user.email))) {
    redirect("/dashboard");
  }

  const [completedPayments, organizations, payouts, recentPayments] = await Promise.all([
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
        subscriptionUnlimited: true,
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
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 40,
      include: {
        organization: { select: { name: true } },
        site: { select: { name: true } },
      },
    }),
  ]);

  const planPayments = completedPayments.filter((p) => p.purpose === PaymentPurpose.SAAS_SUBSCRIPTION);
  const voucherPayments = completedPayments.filter((p) => p.purpose === PaymentPurpose.VOUCHER_PURCHASE);
  const platformVoucherPayments = voucherPayments.filter((p) => p.paymentMode === PaymentMode.PLATFORM);
  const customVoucherPayments = voucherPayments.filter((p) => p.paymentMode === PaymentMode.CUSTOM_SNIPPE);

  const totalPlansTzs = planPayments.reduce((s, p) => s + p.amountTzs, 0);
  const totalPlatformFeesTzs = platformVoucherPayments.reduce(
    (s, p) => s + (p.platformFeeTzs ?? platformFeeTzs(p.amountTzs, PaymentMode.PLATFORM)),
    0,
  );
  const tenantOrganizations = organizations.filter((org) => org.id !== user.organizationId);
  const totalWalletLiabilityTzs = tenantOrganizations.reduce((s, org) => s + org.walletBalanceTzs, 0);
  const customVoucherGrossTzs = customVoucherPayments.reduce((s, p) => s + p.amountTzs, 0);

  const orgItems: AdminOrgItem[] = tenantOrganizations.map((org) => ({
    id: org.id,
    name: org.name,
    subscriptionPlan: org.subscriptionPlan ? String(org.subscriptionPlan) : null,
    subscriptionStatus: String(org.subscriptionStatus),
    subscriptionUnlimited: org.subscriptionUnlimited,
    walletBalanceTzs: org.walletBalanceTzs,
    payoutMethod: org.payoutMethod,
    payoutPhone: org.payoutPhone,
    sitesCount: org._count.sites,
    vouchersCount: org._count.vouchers,
    sessionsCount: org._count.deviceSessions,
  }));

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
            {ledger.platformCommission}
          </p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">
            TZS {totalPlatformFeesTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">
            {ledger.platformCommissionHint(platformVoucherPayments.length)}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">
            {isSw ? "Jumla ya BandoSpot" : "BandoSpot total"}: TZS{" "}
            {(totalPlansTzs + totalPlatformFeesTzs).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            {ledger.platformWalletLiability}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#0f6e56]">
            TZS {totalWalletLiabilityTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">{ledger.platformWalletLiabilityHint}</p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            {ledger.customSnippeGross}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#10231f]">
            TZS {customVoucherGrossTzs.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">{ledger.customSnippeHint(customVoucherPayments.length)}</p>
        </div>
      </div>

      {/* Maombi ya Kutoa Pesa (Payout Requests) */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">{isSw ? "Maombi ya Kutoa Pesa (Payout Requests)" : "Payout Requests"}</h2>
        <p className="mt-1 text-sm text-[#10231f]/70">{ledger.payoutPendingHint}</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">{isSw ? "Tarehe" : "Date"}</th>
                <th className="py-3 pr-4">{isSw ? "Mmiliki (Shirika)" : "Owner (Org)"}</th>
                <th className="py-3 pr-4">{isSw ? "Njia & Namba" : "Method & Number"}</th>
                <th className="py-3 pr-4">{isSw ? "Kiasi" : "Amount"}</th>
                <th className="py-3 pr-4">{isSw ? "Hali" : "Status"}</th>
                <th className="py-3 text-right">{isSw ? "Hatua" : "Action"}</th>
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
                            placeholder={isSw ? "Ref ya muamala" : "Transaction ref"}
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
        <h2 className="text-lg font-semibold text-[#10231f]">{isSw ? "Salio la Kila Mmiliki (Organization Wallets)" : "Organization Wallets"}</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">{isSw ? "Kampuni / Mmiliki" : "Company / Owner"}</th>
                <th className="py-3 pr-4">Plan</th>
                <th className="py-3 pr-4">{isSw ? "Namba ya Malipo" : "Payout Number"}</th>
                <th className="py-3 text-right">{isSw ? "Salio la Wallet" : "Wallet Balance"}</th>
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

      
      <AdminTenantsFilter
        organizations={orgItems}
        onUpdateSubscription={updateOrganizationSubscription}
      />

      {/* Historia ya Malipo (Payment History) */}
      <section className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#10231f]">
            Historia ya Malipo ({recentPayments.length})
          </h2>
          <p className="text-xs text-[#10231f]/70">
            Miamala ya hivi karibuni ya vifurushi vya SaaS na malipo ya vocha za wateja.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#f7f4ee] text-xs uppercase text-[#3e524c]">
              <tr>
                <th className="px-3 py-2.5">{isSw ? "Shirika / Site" : "Organization / Site"}</th>
                <th className="px-3 py-2.5">{isSw ? "Lengo" : "Purpose"}</th>
                <th className="px-3 py-2.5">{isSw ? "Kiasi" : "Amount"}</th>
                <th className="px-3 py-2.5">{isSw ? "Hali" : "Status"}</th>
                <th className="px-3 py-2.5">{isSw ? "Tarehe" : "Date"}</th>
              </tr>
            </thead>
            <tbody>
              {recentPayments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-xs text-[#3e524c]">
                    Hakuna malipo yaliyorekodiwa bado.
                  </td>
                </tr>
              ) : (
                recentPayments.map((p) => (
                  <tr key={p.id} className="border-t border-[#10231f]/10">
                    <td className="px-3 py-3">
                      <p className="font-semibold text-[#10231f]">{p.organization?.name ?? "?"}</p>
                      <p className="text-xs text-[#3e524c]">{p.site?.name ?? "Platform Plan"}</p>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-[#10231f]">{p.purpose}</td>
                    <td className="px-3 py-3 font-mono text-xs font-semibold text-[#0f6e56]">
                      TZS {p.amountTzs.toLocaleString()}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-[#e7f5ef] px-2.5 py-0.5 text-xs font-semibold text-[#0c5a47]">
                        {p.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-xs text-[#3e524c]">
                      {new Date(p.createdAt).toLocaleString("en-GB")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
