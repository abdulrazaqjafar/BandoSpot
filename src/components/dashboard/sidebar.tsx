import { logout } from "@/app/actions/auth";
import type { CurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/access";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

type NavItem =
  | { readonly href: string; readonly key: string; readonly ownerOnly: boolean }
  | { readonly href: string; readonly customLabel: string; readonly ownerOnly: boolean };

const hrefs: readonly NavItem[] = [
  { href: "/dashboard", key: "overview", ownerOnly: false },
  { href: "/dashboard/sites", key: "sites", ownerOnly: false },
  { href: "/dashboard/packages", key: "packages", ownerOnly: true },
  { href: "/dashboard/cashiers", key: "cashiers", ownerOnly: true },
  { href: "/dashboard/vouchers", key: "vouchers", ownerOnly: false },
  { href: "/dashboard/devices", key: "devices", ownerOnly: false },
  { href: "/dashboard/network-map", customLabel: "Network map", ownerOnly: false },
  { href: "/dashboard/sales", key: "sales", ownerOnly: false },
  { href: "/dashboard/wallet", key: "wallet", ownerOnly: true },
  { href: "/dashboard/billing", key: "billing", ownerOnly: true },
  { href: "/dashboard/ai-insights", key: "insights", ownerOnly: false },
];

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
  const links = hrefs.filter((link) => owner || !link.ownerOnly).map((link) => {
    if ("customLabel" in link) {
      return { href: link.href, label: link.customLabel };
    }
    const label =
      link.key === "wallet"
        ? navLabels.wallet ?? (locale === "sw" ? "Pochi & Malipo" : "Wallet & Payouts")
        : navLabels[link.key] ?? link.key;
    return { href: link.href, label };
  });

  return (
    <SidebarNav
      links={links}
      organizationName={user.organizationName}
      userName={user.name}
      roleLabel={owner ? t.owner : t.cashier}
      profileLabel={t.profile.title}
      signOutLabel={t.signOut}
      banner={banner}
      accessAllowed={user.access.allowed}
      locale={locale}
      logoutAction={logout}
    />
  );
}
