import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import { CreateCashierForm, RemoveCashierButton } from "@/components/cashiers/cashier-form";
import { ResetCashierPasswordForm } from "@/components/profile/password-forms";
import { messages } from "@/lib/i18n";
import { accessDeniedMessage } from "@/lib/access";
import { guardTenantOwner } from "@/lib/platform-admin-dashboard";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/page-header";

async function CashiersPanel() {
  const user = await guardTenantOwner();
  const locale = await getLocale();
  const t = ui(locale).dash;
  const profile = messages(locale).profile;
  const denied = accessDeniedMessage(user.access, locale);
  const [sites, cashiers] = await Promise.all([
    prisma.site.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: { organizationId: user.organizationId, role: "SITE_CASHIER" },
      orderBy: { createdAt: "desc" },
      include: { assignedSite: { select: { name: true, nasIdentifier: true } } },
    }),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader eyebrow="BandoSpot" title={t.cashiersTitle} description={t.cashiersBody} />
      {denied ? (
        <p className="rounded-xl bg-[#f8e8e8] px-4 py-3 text-sm text-[#9b2c2c]">{denied}</p>
      ) : null}
      <section className="panel p-5">
        <h2 className="text-lg font-semibold text-[#10231f]">{t.newCashier}</h2>
        <p className="mt-1 mb-4 text-sm text-[#243833]">{profile.resetBody}</p>
        <CreateCashierForm sites={sites} disabled={Boolean(denied)} />
      </section>
      <section className="overflow-x-auto panel">
        {cashiers.length === 0 ? (
          <p className="px-5 py-8 text-sm text-[#243833]">{t.noCashiers}</p>
        ) : (
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#f7f4ee] text-[#3e524c]">
              <tr>
                <th className="px-4 py-3 font-medium">{t.name}</th>
                <th className="px-4 py-3 font-medium">{t.email}</th>
                <th className="px-4 py-3 font-medium">{t.assignedSite}</th>
                <th className="px-4 py-3 font-medium">{profile.resetTitle}</th>
                <th className="px-4 py-3 font-medium">{t.staffActions}</th>
              </tr>
            </thead>
            <tbody>
              {cashiers.map((cashier) => (
                <tr key={cashier.id} className="border-t border-[#10231f]/8">
                  <td className="px-4 py-3 font-medium">{cashier.name}</td>
                  <td className="px-4 py-3">{cashier.email}</td>
                  <td className="px-4 py-3">
                    {cashier.assignedSite
                      ? `${cashier.assignedSite.name} · ${cashier.assignedSite.nasIdentifier}`
                      : t.unassigned}
                  </td>
                  <td className="px-4 py-3">
                    <ResetCashierPasswordForm cashierId={cashier.id} disabled={Boolean(denied)} />
                  </td>
                  <td className="px-4 py-3">
                    <RemoveCashierButton
                      cashierId={cashier.id}
                      cashierName={cashier.name}
                      disabled={Boolean(denied)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default function CashiersPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CashiersPanel />
    </Suspense>
  );
}
