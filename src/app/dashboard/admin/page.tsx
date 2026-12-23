import { redirect } from "next/navigation";
import { isPlatformAdmin } from "@/app/actions/admin";
import { AdminAuditFeed } from "@/components/dashboard/admin/admin-audit-feed";
import { AdminKpiRow } from "@/components/dashboard/admin/admin-kpi-row";
import { AdminNetworkHealth } from "@/components/dashboard/admin/admin-network-health";
import { AdminPayoutQueue } from "@/components/dashboard/admin/admin-payout-queue";
import { AdminTenantsPanel } from "@/components/dashboard/admin/admin-tenants-panel";
import { requireUser } from "@/lib/auth";
import { loadAdminConsoleData } from "@/lib/admin-console";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";

export default async function PlatformAdminPage() {
  const user = await requireUser();
  if (!(await isPlatformAdmin(user.email))) {
    redirect("/dashboard");
  }

  const locale = await getLocale();
  const copy = ui(locale).adminConsole;
  const data = await loadAdminConsoleData(user.organizationId);

  return (
    <div className="space-y-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#6b4a12]">Super Admin</p>
        <h1 className="text-2xl font-bold tracking-tight text-[#10231f]">{copy.title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#10231f]/70">{copy.subtitle}</p>
      </header>

      <AdminKpiRow data={data} copy={copy} />

      <AdminPayoutQueue payouts={data.pendingPayouts} copy={copy} sectionTitle={copy.sections.payouts} />

      <AdminTenantsPanel
        organizations={data.organizations}
        copy={copy}
        sectionTitle={copy.sections.tenants}
      />

      <AdminNetworkHealth
        siteHealth={data.siteHealth}
        stuckPayments={data.stuckPayments}
        copy={copy}
        sectionTitle={copy.sections.network}
      />

      <AdminAuditFeed entries={data.auditEntries} copy={copy} sectionTitle={copy.sections.audit} />
    </div>
  );
}