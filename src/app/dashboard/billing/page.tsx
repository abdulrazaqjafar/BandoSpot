import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import { SubscriptionPlan } from "@prisma/client";
import { BillingCheckout } from "@/components/billing/billing-checkout";
import { guardTenantOwner } from "@/lib/platform-admin-dashboard";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { formatWhen } from "@/lib/packages";
import { billingView, formatPlanPrice, formatTrialRemaining, SAAS_PLANS, siteLimitFor } from "@/lib/plans";
import { prisma } from "@/lib/prisma";
import { ui } from "@/lib/ui-copy";
import { PageHeader } from "@/components/ui/page-header";

function planLabel(plan: SubscriptionPlan | null, fallback: string) {
  return SAAS_PLANS.find((item) => item.id === plan)?.name ?? fallback;
}

async function BillingPanel() {
  const user = await guardTenantOwner();
  const locale = await getLocale();
  const t = messages(locale);
  const copy = ui(locale).dash;
  const [organization, siteCount] = await Promise.all([
    prisma.organization.findUniqueOrThrow({
      where: { id: user.organizationId },
      select: {
        subscriptionStatus: true,
        subscriptionPlan: true,
        subscriptionUnlimited: true,
        trialEndsAt: true,
        subscriptionEndsAt: true,
      },
    }),
    prisma.site.count({ where: { organizationId: user.organizationId } }),
  ]);
  const view = billingView(organization);
  const limit = siteLimitFor(organization.subscriptionPlan, {
    unlimited: organization.subscriptionUnlimited,
  });
  const tone =
    view.kind === "UNLIMITED"
      ? "bg-[#e7f5ef] text-[#0c5a47]"
      : view.kind === "ACTIVE"
        ? "bg-[#e7f5ef] text-[#0c5a47]"
        : view.kind === "TRIAL"
          ? "bg-[#f8efe0] text-[#6b4a12]"
          : "bg-[#f8e8e8] text-[#9b2c2c]";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader eyebrow="BandoSpot" title={t.billing.title} description={t.billing.body} />
      <section className={`rounded-2xl px-5 py-4 ${tone}`}>
        <p className="text-xs font-semibold uppercase tracking-wide">
          {view.kind === "UNLIMITED" ? copy.unlimitedBadge : view.kind}
        </p>
        {view.kind === "UNLIMITED" ? (
          <p className="mt-1 text-sm font-medium">{t.billing.unlimited}</p>
        ) : null}
        {view.kind === "TRIAL" ? (
          <p className="mt-1 text-sm font-medium">
            {t.billing.trialEnds(formatTrialRemaining(view, locale), formatWhen(view.endsAt, locale))}
          </p>
        ) : null}
        {view.kind === "ACTIVE" ? (
          <p className="mt-1 text-sm font-medium">
            {view.endsAt
              ? t.billing.activeUntil(planLabel(view.plan, copy.noPlan), formatWhen(view.endsAt, locale))
              : t.billing.active(planLabel(view.plan, copy.noPlan))}
          </p>
        ) : null}
        {view.kind === "EXPIRED" ? (
          <p className="mt-1 text-sm font-medium">
            {t.billing.expired}
          </p>
        ) : null}
        <p className="mt-2 text-sm">
          {t.billing.sites(siteCount)}
          {limit === null ? "" : ` · ${copy.planLimit(limit)}`}
          {organization.subscriptionPlan
            ? ` · ${formatPlanPrice(SAAS_PLANS.find((plan) => plan.id === organization.subscriptionPlan)?.priceTzs ?? 0, locale)}`
            : ""}
        </p>
      </section>
      {view.kind === "UNLIMITED" ? null : (
        <BillingCheckout
          plans={SAAS_PLANS.map((plan) => ({
            ...plan,
            summary: t.plans[plan.id].summary,
            features: t.plans[plan.id].features,
          }))}
        />
      )}
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <BillingPanel />
    </Suspense>
  );
}
