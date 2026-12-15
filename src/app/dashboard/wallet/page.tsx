import { PaymentPurpose, PaymentStatus } from "@prisma/client";
import { requireOwner } from "@/lib/auth";
import { decryptSecret } from "@/lib/crypto";
import { getLocale } from "@/lib/locale";
import { prisma } from "@/lib/prisma";
import { snippeWebhookUrl } from "@/lib/snippe";
import { WalletClient } from "@/components/wallet/wallet-client";

export default async function WalletPage() {
  const user = await requireOwner();
  const locale = await getLocale();
  const isSw = locale === "sw";

  const [organization, sites, completedOnlinePayments, payoutRequests] = await Promise.all([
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
        platformFeeTzs: true,
      },
    }),
    prisma.payoutRequest.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const grossOnlineTzs = completedOnlinePayments.reduce((sum, p) => sum + p.amountTzs, 0);
  const netOnlineTzs = completedOnlinePayments.reduce(
    (sum, p) =>
      sum +
      (p.netAmountTzs ??
        (p.paymentMode === "CUSTOM_SNIPPE" ? p.amountTzs : Math.round(p.amountTzs * 0.97))),
    0,
  );
  const totalWithdrawnOrPendingTzs = payoutRequests
    .filter((r) => r.status !== "REJECTED")
    .reduce((sum, r) => sum + r.amountTzs, 0);

  const siteBreakdown = sites.map((site) => {
    const sitePayments = completedOnlinePayments.filter((p) => p.siteId === site.id);
    const gross = sitePayments.reduce((s, p) => s + p.amountTzs, 0);
    const net = sitePayments.reduce(
      (s, p) =>
        s +
        (p.netAmountTzs ??
          (p.paymentMode === "CUSTOM_SNIPPE" ? p.amountTzs : Math.round(p.amountTzs * 0.97))),
      0,
    );
    return {
      ...site,
      transactionsCount: sitePayments.length,
      grossTzs: gross,
      netTzs: net,
    };
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#10231f]">
          {isSw ? "Pochi ya Mmiliki & Malipo (Wallet)" : "Owner Wallet & Payouts"}
        </h1>
        <p className="mt-1 text-sm text-[#10231f]/70">
          {isSw
            ? "Fuatilia mapato ya mauzo ya vocha za mtandaoni (Snippe), chagua akaunti ya kupokea malipo, na utoe pesa zako."
            : "Track online Snippe voucher earnings, choose how you receive payments, and withdraw your balance."}
        </p>
      </div>

      {/* Kadi za Muhtasari wa Fedha */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl bg-[#10231f] p-6 text-[#f4f1ea]">
          <p className="text-xs font-medium uppercase tracking-wider text-white/70">
            {isSw ? "Salio la BandoSpot Wallet" : "BandoSpot Wallet Balance"}
          </p>
          <p className="mt-2 text-3xl font-bold text-[#e8a317]">
            TZS {organization.walletBalanceTzs.toLocaleString()}
          </p>
          <p className="mt-2 text-xs text-white/70">
            {organization.payoutPhone
              ? `${organization.payoutMethod}: ${organization.payoutPhone}`
              : isSw
                ? "Hujaweka namba ya kupokea malipo"
                : "No payout destination set"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            {isSw ? "Jumla ya Mauzo ya Online (Net)" : "Total Online Earnings (Net)"}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#10231f]">TZS {netOnlineTzs.toLocaleString()}</p>
          <p className="mt-2 text-xs text-[#10231f]/60">
            {isSw
              ? `Jumla ghafi: TZS ${grossOnlineTzs.toLocaleString()} (ikiwa ni pamoja na Snippe yako)`
              : `Gross collected: TZS ${grossOnlineTzs.toLocaleString()} (including direct Snippe)`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">
            {isSw ? "Pesa Zilizotolewa / Maombi" : "Total Withdrawn / Requested"}
          </p>
          <p className="mt-2 text-2xl font-bold text-[#10231f]">
            TZS {totalWithdrawnOrPendingTzs.toLocaleString()}
          </p>
          <p className="mt-2 text-xs text-[#10231f]/60">
            {isSw
              ? "Mauzo ya Cash (Cashier) yanabaki 100% mkononi mwako."
              : "Cash voucher sales stay 100% with you."}
          </p>
        </div>
      </div>

      {/* Fomu za Mipangilio ya Snippe/Wallet na Kutoa Pesa */}
      <WalletClient
        paymentMode={organization.paymentMode}
        hasCustomSnippeKey={Boolean(decryptSecret(organization.customSnippeApiKey))}
        hasCustomWebhookSecret={Boolean(decryptSecret(organization.customSnippeWebhookSecret))}
        customWebhookUrl={snippeWebhookUrl(organization.id)}
        walletBalanceTzs={organization.walletBalanceTzs}
        payoutMethod={organization.payoutMethod}
        payoutPhone={organization.payoutPhone}
        locale={locale}
      />

      {/* Mchanganuo wa Mapato ya Kila Site Pekee */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">
          {isSw ? "Mapato ya Online Kwa Kila Site" : "Online Earnings Breakdown by Site"}
        </h2>
        <p className="mt-1 text-sm text-[#10231f]/70">
          {isSw
            ? "Kila site inarekodi miamala yake pekee ili ujue eneo linaloingiza faida zaidi."
            : "Each site tracks its own transactions independently."}
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">Site</th>
                <th className="py-3 pr-4">{isSw ? "Eneo" : "Location"}</th>
                <th className="py-3 pr-4">{isSw ? "Miamala" : "Transactions"}</th>
                <th className="py-3 pr-4">{isSw ? "Jumla Ghafi" : "Gross (TZS)"}</th>
                <th className="py-3 text-right">{isSw ? "Mapato Halisi (Net)" : "Net Earnings (TZS)"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#10231f]/8">
              {siteBreakdown.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#10231f]/60">
                    {isSw ? "Bado hujatengeneza site yoyote." : "No sites created yet."}
                  </td>
                </tr>
              ) : (
                siteBreakdown.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4 font-medium text-[#10231f]">{s.name}</td>
                    <td className="py-3 pr-4 text-[#10231f]/70">{s.location}</td>
                    <td className="py-3 pr-4">{s.transactionsCount}</td>
                    <td className="py-3 pr-4">TZS {s.grossTzs.toLocaleString()}</td>
                    <td className="py-3 text-right font-semibold text-emerald-700">
                      TZS {s.netTzs.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historia ya Maombi ya Kutoa Pesa */}
      <div className="rounded-2xl border border-[#10231f]/12 bg-white p-6">
        <h2 className="text-lg font-semibold text-[#10231f]">
          {isSw ? "Historia ya Kutoa Pesa (Payout History)" : "Payout Request History"}
        </h2>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#10231f]/10 text-xs uppercase text-[#10231f]/60">
                <th className="py-3 pr-4">{isSw ? "Tarehe" : "Date"}</th>
                <th className="py-3 pr-4">{isSw ? "Njia" : "Method"}</th>
                <th className="py-3 pr-4">{isSw ? "Namba" : "Destination"}</th>
                <th className="py-3 pr-4">{isSw ? "Kiasi" : "Amount"}</th>
                <th className="py-3 text-right">{isSw ? "Hali" : "Status"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#10231f]/8">
              {payoutRequests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#10231f]/60">
                    {isSw ? "Bado hujaomba kutoa pesa." : "No payout requests yet."}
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