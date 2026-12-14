import { LogOut, Wifi } from "lucide-react";
import Link from "next/link";
import { logout } from "@/app/actions/auth";
import type { CurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/access";
import { LanguageSwitch } from "@/components/language-switch";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

const hrefs = [
  { href: "/dashboard", key: "overview", ownerOnly: false },
  { href: "/dashboard/sites", key: "sites", ownerOnly: false },
  { href: "/dashboard/packages", key: "packages", ownerOnly: true },
  { href: "/dashboard/cashiers", key: "cashiers", ownerOnly: true },
  { href: "/dashboard/vouchers", key: "vouchers", ownerOnly: false },
  { href: "/dashboard/devices", key: "devices", ownerOnly: false },
  { href: "/dashboard/sales", key: "sales", ownerOnly: false },
  { href: "/dashboard/wallet", key: "wallet", ownerOnly: true },
  { href: "/dashboard/billing", key: "billing", ownerOnly: true },
  { href: "/dashboard/ai-insights", key: "insights", ownerOnly: false },
] as const;

export async function Sidebar({ user }: { user: CurrentUser }) {
  const locale = await getLocale();
  const t = messages(locale);
  const owner = isOwner(user.role);
  const banner = user.access.allowed
    ? user.access.kind === "trial"
      ? t.trialBanner(user.access.daysLeft)
      : t.subscriptionActive
    : user.access.kind === "trial_ended"
      ? t.trialEnded
      : t.subscriptionInactive;

  const navLabels = t.nav as Record<string, string>;
  const links = hrefs.map((link) => ({
    href: link.href,
    label:
      link.key === "wallet"
        ? navLabels.wallet ?? (locale === "sw" ? "Pochi & Malipo" : "Wallet & Payouts")
        : navLabels[link.key],
    ownerOnly: link.ownerOnly,
  }));

  return (
    <aside className="flex w-full flex-col bg-[#10231f] text-[#f4f1ea] print:hidden md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto">
      <div className="border-b border-white/10 px-5 py-5">
        <p className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-lg bg-[#e8a317]/15">
            <Wifi className="size-4 text-[#e8a317]" />
          </span>
          BandoSpot
        </p>
        <p className="mt-3 truncate text-sm text-white/80">{user.organizationName}</p>
      </div>
      <div
        className={`mx-4 mt-4 rounded-xl px-3 py-2 text-sm font-medium ${
          user.access.allowed ? "bg-[#e8a317] text-[#10231f]" : "bg-[#9b2c2c] text-white"
        }`}
      >
        {banner}
      </div>
      <SidebarNav links={links.filter((link) => owner || !link.ownerOnly)} />
      <div className="mt-auto border-t border-white/10 p-4">
        <Link
          href="/dashboard/profile"
          className="block rounded-xl px-2 py-2 transition hover:bg-white/8"
        >
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="text-xs text-white/70">{owner ? t.owner : t.cashier}</p>
          <p className="mt-1 text-xs font-semibold text-[#e8a317]">{t.profile.title}</p>
        </Link>
        <div className="mt-3 flex items-center justify-between gap-3">
          <LanguageSwitch locale={locale} tone="dark" />
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 text-sm text-[#e8a317] hover:underline"
            >
              <LogOut className="size-4" />
              {t.signOut}
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}