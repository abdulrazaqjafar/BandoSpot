import type { AdminConsoleData } from "@/lib/admin-console";
import type { UiCopy } from "@/lib/ui-copy";

function Tzs({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={`font-bold tabular-nums tracking-tight ${className ?? ""}`}>
      TZS {amount.toLocaleString("en-US")}
    </span>
  );
}

export function AdminKpiRow({
  data,
  copy,
}: {
  data: Pick<
    AdminConsoleData,
    | "orgCounts"
    | "totalOrganizations"
    | "siteCount"
    | "onlineDeviceCount"
    | "platformWalletLiabilityTzs"
    | "platformVoucherNetTzs"
    | "paidPlatformPayoutsTzs"
    | "customSnippeGrossTzs"
    | "customSnippeCount"
    | "pendingPayoutCount"
    | "pendingPayoutTzs"
    | "saasPlanRevenueTzs"
  >;
  copy: UiCopy["adminConsole"];
}) {
  const k = copy.kpis;
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-2xl bg-[#10231f] p-5 text-[#f4f1ea]">
          <p className="text-xs font-medium uppercase tracking-wider text-white/70">{k.organizations}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums">{data.totalOrganizations}</p>
          <p className="mt-2 text-xs text-white/75">
            {k.orgBreakdown(data.orgCounts.active, data.orgCounts.trial, data.orgCounts.suspended)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">{k.sitesDevices}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums text-[#10231f]">{data.siteCount}</p>
          <p className="mt-1 text-sm text-[#10231f]/75">
            {k.sitesDevicesSub(data.siteCount, data.onlineDeviceCount)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#10231f]/12 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">{k.platformLiability}</p>
          <p className="mt-2 text-2xl text-[#0f6e56]">
            <Tzs amount={data.platformWalletLiabilityTzs} />
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">
            {k.platformLiabilityHint(
              data.platformVoucherNetTzs.toLocaleString("en-US"),
              data.paidPlatformPayoutsTzs.toLocaleString("en-US"),
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-dashed border-[#10231f]/20 bg-[#faf8f4] p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#10231f]/60">{k.customGross}</p>
          <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-[#9b2c2c]">{k.notInWallet}</p>
          <p className="mt-2 text-2xl text-[#10231f]">
            <Tzs amount={data.customSnippeGrossTzs} />
          </p>
          <p className="mt-1 text-xs text-[#10231f]/60">{k.customCount(data.customSnippeCount)}</p>
        </div>

        <div className="rounded-2xl border border-[#e8a317]/40 bg-[#fff9eb] p-5 sm:col-span-2 xl:col-span-1">
          <p className="text-xs font-medium uppercase tracking-wider text-[#6b4a12]">{k.pendingPayouts}</p>
          <p className="mt-2 text-2xl text-[#6b4a12]">
            <Tzs amount={data.pendingPayoutTzs} />
          </p>
          <p className="mt-1 text-xs font-medium text-[#6b4a12]/90 tabular-nums">
            {k.pendingSum(data.pendingPayoutCount, data.pendingPayoutTzs.toLocaleString("en-US"))}
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs text-[#10231f]/55">
        {k.saasNote(data.saasPlanRevenueTzs.toLocaleString("en-US"))}
      </p>
    </>
  );
}