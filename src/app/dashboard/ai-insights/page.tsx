import { Suspense } from "react";
import { PageLoading } from "@/components/ui/page-loading";
import { AiAlertActions } from "@/components/dashboard/ai-alert-actions";
import { isOwner } from "@/lib/access";
import { requireUser } from "@/lib/auth";
import { loadInsights } from "@/lib/ai-insights";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { runLiveDiagnostic } from "@/app/actions/ai-insights";
import { Button } from "@/components/ui/button";

function gaugeColor(percent: number, pressured: boolean) {
  if (percent >= 100) return "bg-[#9b2c2c]";
  if (pressured) return "bg-[#e8a317]";
  return "bg-[#0f6e56]";
}

async function InsightsPanel() {
  const user = await requireUser();
  const t = messages(await getLocale());
  const owner = isOwner(user.role);
  const { report, cards } = await loadInsights(user);
  const unread = cards.filter((card) => !card.readAt);
  const read = cards.filter((card) => card.readAt);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#10231f]">{t.nav.insights}</h1>
          <p className="mt-1 max-w-2xl text-sm text-[#243833]">{report.summary}</p>
        </div>
        <form action={runLiveDiagnostic}>
          <Button type="submit">{t.ai.run}</Button>
        </form>
      </div>

      {report.gauges.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#10231f]/20 bg-white px-5 py-8 text-sm text-[#243833]">
          {owner ? t.ai.noSitesOwner : t.ai.noSitesCashier}
        </p>
      ) : (
        <section className="grid gap-4">
          {report.gauges.map((gauge) => (
            <article key={gauge.siteId} className="panel p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#10231f]">{gauge.siteName}</h2>
                  <p className="text-sm text-[#3e524c]">{gauge.routerModel}</p>
                </div>
                <p className="text-sm font-medium text-[#10231f]">
                  {t.ai.active(gauge.activeUsers, gauge.limit)}
                </p>
              </div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#10231f]/10">
                <div
                  className={`h-full rounded-full ${gaugeColor(gauge.percent, gauge.pressured)}`}
                  style={{ width: `${Math.min(gauge.percent, 100)}%` }}
                />
              </div>
              <p className="mt-2 text-sm text-[#243833]">
                {t.ai.ofLimit(gauge.percent)}{" "}
                {gauge.issueCount === 0 ? t.ai.smooth : t.ai.attention(gauge.issueCount)}
              </p>
            </article>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold text-[#10231f]">{t.ai.alerts}</h2>
        {unread.length === 0 && read.length === 0 ? (
          <p className="panel px-5 py-6 text-sm text-[#0c5a47]">{t.ai.noAlerts}</p>
        ) : null}
        {[...unread, ...read].map((card) => (
          <article key={card.fingerprint} className="panel p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6e56]">
              {card.alert.kind === "CAPACITY_WARNING" ? t.ai.capacityWarning : t.ai.clientIssue}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-[#10231f]">{card.alert.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[#10231f]/80">{card.message}</p>
            {card.alert.kind === "CLIENT_ISSUE" ? (
              <p className="mt-2 font-mono text-xs text-[#3e524c]">
                {card.alert.deviceModel} · {card.alert.macAddress} · {card.alert.ipAddress}
              </p>
            ) : null}
            <AiAlertActions
              fingerprint={card.fingerprint}
              siteId={card.alert.siteId}
              kind={card.alert.kind}
              title={card.alert.title}
              message={card.message}
              basis={card.alert.basis}
              deviceModel={card.alert.kind === "CLIENT_ISSUE" ? card.alert.deviceModel : undefined}
              macAddress={card.alert.kind === "CLIENT_ISSUE" ? card.alert.macAddress : undefined}
              ipAddress={card.alert.kind === "CLIENT_ISSUE" ? card.alert.ipAddress : undefined}
              read={Boolean(card.readAt)}
            />
          </article>
        ))}
      </section>
    </div>
  );
}

export default function AiInsightsPage() {
  return (
    <Suspense fallback={<PageLoading />}>
      <InsightsPanel />
    </Suspense>
  );
}
