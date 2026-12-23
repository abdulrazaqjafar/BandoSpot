import { isPlatformAdmin } from "@/app/actions/admin";
import { logout } from "@/app/actions/auth";
import type { CurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/access";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

type NavItem = { readonly href: string; readonly key: string; readonly ownerOnly: boolean };

const hrefs: readonly NavItem[] = [
  { href: "/dashboard", key: "overview", ownerOnly: false },
  { href: "/dashboard/sites", key: "sites", ownerOnly: false },
  { href: "/dashboard/packages", key: "packages", ownerOnly: true },
  { href: "/dashboard/cashiers", key: "cashiers", ownerOnly: true },
  { href: "/dashboard/vouchers", key: "vouchers", ownerOnly: false },
  { href: "/dashboard/devices", key: "devices", ownerOnly: false },
  { href: "/dashboard/network-map", key: "networkMap", ownerOnly: false },
  { href: "/dashboard/sales", key: "sales", ownerOnly: false },
  { href: "/dashboard/wallet", key: "wallet", ownerOnly: true },
  { href: "/dashboard/billing", key: "billing", ownerOnly: true },
  { href: "/dashboard/ai-insights", key: "insights", ownerOnly: false },
];

export async function Sidebar({ user }: { user: CurrentUser }) {
  const locale = await getLocale();
  const t = messages(locale);
  const owner = isOwner(user.role);
  const platformAdmin =
    user.access.kind === "platform_admin" || (await isPlatformAdmin(user.email));
  const banner = platformAdmin
    ? t.superAdminBanner
    : user.access.kind === "unlimited"
      ? ""
      : user.access.allowed
        ? user.access.kind === "trial"
          ? t.trialBanner(user.access.daysLeft)
          : t.subscriptionActive
        : user.access.kind === "trial_ended"
          ? t.trialEnded
          : user.access.kind === "platform_admin"
            ? t.superAdminBanner
            : t.subscriptionInactive;

  const navLabels = t.nav as Record<string, string>;
  const tenantLinks = hrefs
    .filter((link) => link.href !== "/dashboard")
    .filter((link) => owner || !link.ownerOnly)
    .map((link) => ({
      href: link.href,
      label: navLabels[link.key] ?? link.key,
    }));

  const links = platformAdmin
    ? [
        {
          href: "/dashboard/admin",
          label: navLabels.platformAdmin ?? "Platform admin",
        },
        {
          href: "/dashboard/profile",
          label: t.profile.title,
        },
      ]
    : [
        {
          href: "/dashboard",
          label: navLabels.overview ?? "Overview",
        },
        ...tenantLinks,
      ];

  return (
    <SidebarNav
      links={links}
      mode={platformAdmin ? "platform" : "tenant"}
      organizationName={platformAdmin ? "BandoSpot Platform" : user.organizationName}
      userName={user.name}
      roleLabel={platformAdmin ? t.superAdmin : owner ? t.owner : t.cashier}
      profileLabel={t.profile.title}
      signOutLabel={t.signOut}
      banner={banner}
      accessAllowed={user.access.allowed}
      locale={locale}
      logoutAction={logout}
    />
  );
}
