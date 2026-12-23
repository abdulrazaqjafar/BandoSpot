import { PaymentMode, PaymentPurpose, PaymentStatus, PayoutStatus } from "@prisma/client";
import { guardTenantOwner } from "@/lib/platform-admin-dashboard";
import { decryptSecret } from "@/lib/crypto";
import { getLocale } from "@/lib/locale";
import { ownerNetTzs } from "@/lib/platform-fee";
import { prisma } from "@/lib/prisma";
import { snippeWebhookUrl } from "@/lib/snippe";
import { ui } from "@/lib/ui-copy";
import { WalletClient } from "@/components/wallet/wallet-client";
import { PageHeader } from "@/components/ui/page-header";

function platformPaymentNet(p: { amountTzs: number; netAmountTzs: number | null }) {
  return p.netAmountTzs ?? ownerNetTzs(p.amountTzs, PaymentMode.PLATFORM);
}

export default async function WalletPage() {
  const user = await guardTenantOwner();
  const locale = await getLocale();
  const w = ui(locale).wallet;

  const [organization, sites, completedOnlinePayments, payoutRequests, pendingPayoutAgg, paidPayoutAgg] =
    await Promise.all([
      prisma.organization.findUniqueOrThrow({
        where: { id: user.organizationId },
        select: {
          id: true,
          paymentMode: true,
          customSnippeApiKey: true,
          customSnippeWebhookSecret: true,
          walletBalanceTzs: true,
          payoutMethod: true,
          payoutPhone: true,
        },
      }),
      prisma.site.findMany({
        where: { organizationId: user.organizationId },
        select: { id: true, name: true, location: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.payment.findMany({
        where: {
          organizationId: user.organizationId,
          purpose: PaymentPurpose.VOUCHER_PURCHASE,
          status: PaymentStatus.COMPLETED,
        },
        select: {
          siteId: true,
          paymentMode: true,
          amountTzs: true,
          netAmountTzs: true,
        },
      }),
      prisma.payoutRequest.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      prisma.payoutRequest.aggregate({
        where: { organizationId: user.organizationId, status: PayoutStatus.PENDING },
        _sum: { amountTzs: true },
      }),
      prisma.payoutRequest.aggregate({
        where: { organizationId: user.organizationId, status: PayoutStatus.PAID },
        _sum: { amountTzs: true },
      }),
    ]);

  const platformPayments = completedOnlinePayments.filter((p) => p.paymentMode === PaymentMode.PLATFORM);
  const customPayments = completedOnlinePayments.filter((p) => p.paymentMode === PaymentMode.CUSTOM_SNIPPE);

  const platformGrossTzs = platformPayments.reduce((sum, p) => sum + p.amountTzs, 0);
  const platformNetTzs = platformPayments.reduce((sum, p) => sum + platformPaymentNet(p), 0);
  const customGrossTzs = customPayments.reduce((sum, p) => sum + p.amountTzs, 0);

  const pendingApprovalTzs = pendingPayoutAgg._sum.amountTzs ?? 0;
  const paidOutTzs = paidPayoutAgg._sum.amountTzs ?? 0;

  const siteBreakdown = sites.map((site) => {
    const sitePlatform = platformPayments.filter((p) => p.siteId === site.id);
    const siteCustom = customPayments.filter((p) => p.siteId === site.id);
    return {
      ...site,
      transactionsCount: sitePlatform.length + siteCustom.length,
      platformNetTzs: sitePlatform.reduce((s, p) => s + platformPaymentNet(p), 0),
      customGrossTzs: siteCustom.reduce((s, p) => s + p.amountTzs, 0),
    };
  });

  return (
    <div className="space-y-8">
      <PageHeader eyebrow="BandoSpot" title={w.pageTitle} description={w.pageDesc} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#10231f] p-6 text-[#f4f1ea] sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wider text-white/70">{w.available}</p>
          <p className="mt-2 text-3xl font-bold text-[#e8a317]">
            TZS {organization.walletBalanceTzs.toLocaleString()}
          </p>
          <p className="mt-2 text-xs text-white/70">{w.availableFootnote}</p>
          <p className="mt-2 text-xs text-white/70">
            {organization.payoutPhone
              ? `${organization.payoutMethod}: ${organization.payoutPhone}`
              : w.noPayoutDestination}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">{w.pendingApproval}</p>
          <p className="mt-2 text-2xl font-bold text-amber-700">
            TZS {pendingApprovalTzs.toLocaleString()}
          </p>
          <p className="mt-2 text-xs text-[#10231f]/60">{w.cashSalesNote}</p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">{w.paidOut}</p>
          <p className="mt-2 text-2xl font-bold text-[#10231f]">TZS {paidOutTzs.toLocaleString()}</p>
          <p className="mt-2 text-xs text-[#10231f]/60">{w.cashSalesNote}</p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">{w.platformWalletNet}</p>
          <p className="mt-2 text-2xl font-bold text-emerald-700">TZS {platformNetTzs.toLocaleString()}</p>
          <p className="mt-2 text-xs text-[#10231f]/60">{w.platformGrossLine(platformGrossTzs.toLocaleString())}</p>
          {customGrossTzs > 0 ? (
            <p className="mt-1 text-xs font-medium text-[#10231f]/70">
              {w.directSnippeLine(customGrossTzs.toLocaleString())}
            </p>
          ) : null}
        </div>
      </div>

      <WalletClient
        paymentMode={organization.paymentMode}
        hasCustomSnippeKey={Boolean(decryptSecret(organization.customSnippeApiKey))}
        hasCustomWebhookSecret={Boolean(decryptSecret(organization.customSnippeWebhookSecret))}
        customWebhookUrl={snippeWebhookUrl(organization.id)}
        walletBalanceTzs={organization.walletBalanceTzs}
        pendingApprovalTzs={pendingApprovalTzs}
        payoutMethod={organization.payoutMethod}
        payoutPhone={organization.payoutPhone}
        locale={locale}
        labels={w}
      />

      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">{w.siteBreakdownTitle}</h2>
        <p className="mt-1 text-sm text-[#10231f]/70">{w.siteBreakdownDesc}</p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">Site</th>
                <th className="py-3 pr-4">{locale === "sw" ? "Eneo" : "Location"}</th>
                <th className="py-3 pr-4">{locale === "sw" ? "Miamala" : "Transactions"}</th>
                <th className="py-3 pr-4">{w.platformNetCol}</th>
                <th className="py-3 text-right">{w.directSnippeCol}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#10231f]/8">
              {siteBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#10231f]/60">
                    {locale === "sw" ? "Bado hujatengeneza site yoyote." : "No sites created yet."}
                  </td>
                </tr>
              ) : (
                siteBreakdown.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4 font-medium text-[#10231f]">{s.name}</td>
                    <td className="py-3 pr-4 text-[#10231f]/70">{s.location}</td>
                    <td className="py-3 pr-4">{s.transactionsCount}</td>
                    <td className="py-3 pr-4 font-semibold text-emerald-700">
                      TZS {s.platformNetTzs.toLocaleString()}
                    </td>
                    <td className="py-3 text-right text-[#10231f]/80">
                      {s.customGrossTzs > 0 ? `TZS ${s.customGrossTzs.toLocaleString()}` : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">{w.payoutHistory}</h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">{locale === "sw" ? "Tarehe" : "Date"}</th>
                <th className="py-3 pr-4">{locale === "sw" ? "Njia" : "Method"}</th>
                <th className="py-3 pr-4">{locale === "sw" ? "Namba" : "Destination"}</th>
                <th className="py-3 pr-4">{locale === "sw" ? "Kiasi" : "Amount"}</th>
                <th className="py-3 text-right">{locale === "sw" ? "Hali" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#10231f]/8">
              {payoutRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#10231f]/60">
                    {w.noPayouts}
                  </td>
                </tr>
              ) : (
                payoutRequests.map((req) => (
                  <tr key={req.id}>
                    <td className="py-3 pr-4 text-[#10231f]/70">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-4 font-medium">{req.payoutMethod}</td>
                    <td className="py-3 pr-4">{req.payoutPhone}</td>
                    <td className="py-3 pr-4 font-semibold">TZS {req.amountTzs.toLocaleString()}</td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          req.status === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : req.status === "REJECTED"
                              ? "bg-red-100 text-red-800"
                              : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}