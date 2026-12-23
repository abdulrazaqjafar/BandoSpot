"use client";

import {
  ChartColumn,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Network,
  LogOut,
  Menu,
  Package,
  Radio,
  Smartphone,
  Sparkles,
  Ticket,
  Users,
  Wallet,
  Wifi,
  X,
  Shield,
  UserCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { LanguageSwitch } from "@/components/language-switch";
import type { Locale } from "@/lib/i18n";

const icons: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/dashboard/sites": Radio,
  "/dashboard/packages": Package,
  "/dashboard/cashiers": Users,
  "/dashboard/vouchers": Ticket,
  "/dashboard/devices": Smartphone,
  "/dashboard/network-map": Network,
  "/dashboard/sales": ChartColumn,
  "/dashboard/wallet": Wallet,
  "/dashboard/billing": CreditCard,
  "/dashboard/ai-insights": Sparkles,
  "/dashboard/admin": Shield,
  "/dashboard/profile": UserCircle,
};

function PendingMark() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 className="ml-auto size-3.5 shrink-0 animate-spin text-[#e8a317]" aria-hidden />;
}

export function SidebarNav({
  links,
  mode = "tenant",
  organizationName,
  userName,
  roleLabel,
  profileLabel,
  signOutLabel,
  banner,
  accessAllowed,
  locale,
  logoutAction,
}: {
  links: { href: string; label: string }[];
  mode?: "tenant" | "platform";
  organizationName: string;
  userName: string;
  roleLabel: string;
  profileLabel: string;
  signOutLabel: string;
  banner: string;
  accessAllowed: boolean;
  locale: Locale;
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const platform = mode === "platform";
  const shellClass = platform
    ? "bg-linear-to-b from-[#1f1440] via-[#171030] to-[#0f0c1f] text-[#f8f4ec]"
    : "bg-[#10231f] text-[#f4f1ea]";
  const bannerClass = platform
    ? "bg-[#352560] text-[#f8efd6] ring-1 ring-[#e8a317]/50"
    : accessAllowed
      ? "bg-[#e8a317] text-[#10231f]"
      : "bg-[#9b2c2c] text-white";
  const accent = platform ? "#c9a227" : "#e8a317";

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const activeLink = links.find((link) =>
    link.href === "/dashboard"
      ? pathname === "/dashboard"
      : link.href === "/dashboard/admin"
        ? pathname === "/dashboard/admin" || pathname === "/dashboard"
        : pathname === link.href || pathname.startsWith(`${link.href}/`),
  );

  function NavItems({ onNavigate }: { onNavigate?: () => void }) {
    return (
      <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
        {links.map((link) => {
          const Icon = icons[link.href] ?? LayoutDashboard;
          const active =
            link.href === "/dashboard"
              ? pathname === "/dashboard"
              : link.href === "/dashboard/admin"
                ? pathname === "/dashboard/admin" || pathname === "/dashboard"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                active
                  ? "bg-white/12 font-semibold text-white shadow-[inset_3px_0_0_var(--nav-accent)]"
                  : "text-white/72 hover:bg-white/8 hover:text-white",
              )}
              style={active ? ({ "--nav-accent": accent } as CSSProperties) : undefined}
            >
              <Icon
                className={cn("size-4 shrink-0", active ? "" : "text-white/55")}
                style={active ? { color: accent } : undefined}
              />
              <span className="truncate">{link.label}</span>
              <PendingMark />
            </Link>
          );
        })}
      </nav>
    );
  }

  function AccountFooter({ onNavigate }: { onNavigate?: () => void }): ReactNode {
    return (
      <div className="mt-auto border-t border-white/10 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Link
          href="/dashboard/profile"
          onClick={onNavigate}
          className="block rounded-xl px-2.5 py-2 transition hover:bg-white/8"
        >
          <p className="truncate text-sm font-medium text-white">{userName}</p>
          <p className="text-xs text-white/70">{roleLabel}</p>
          <p className="mt-1 text-xs font-semibold text-[#e8a317]">{profileLabel}</p>
        </Link>
        <div className="mt-3 flex items-center justify-between gap-3 px-1">
          <LanguageSwitch locale={locale} tone="dark" />
          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-[#e8a317] hover:underline"
            >
              <LogOut className="size-4" />
              {signOutLabel}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile Top Bar (< md) */}
      <header
        className={cn(
          "sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 print:hidden md:hidden",
          shellClass,
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-white/15">
            <img src="/images/bandospot-icon.png" alt="BandoSpot" className="size-6 object-contain" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold leading-tight">BandoSpot</p>
            <p className="truncate text-xs text-white/70">
              {activeLink?.label ?? organizationName}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitch locale={locale} tone="dark" />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            aria-expanded={open}
            className="flex size-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white transition active:scale-95"
          >
            <Menu className="size-5" />
          </button>
        </div>
      </header>

      {/* Mobile Slide-Out Drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 flex md:hidden print:hidden" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="Close menu backdrop"
            onClick={() => setOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <div
            className={cn(
              "relative z-10 flex h-full w-[82%] max-w-xs flex-col overflow-y-auto shadow-2xl",
              shellClass,
            )}
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2.5 text-base font-semibold">
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-white/15",
                      platform ? "bg-[#e8a317]/15" : "bg-white",
                    )}
                  >
                    {platform ? (
                      <Shield className="size-4 text-[#e8a317]" aria-hidden />
                    ) : (
                      <img src="/images/bandospot-icon.png" alt="BandoSpot" className="size-5 object-contain" />
                    )}
                  </span>
                  <span>{platform ? "Platform" : "BandoSpot"}</span>
                </p>
                <p className="mt-1 truncate text-xs text-white/75">{organizationName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="flex size-9 items-center justify-center rounded-lg bg-white/10 text-white"
              >
                <X className="size-5" />
              </button>
            </div>
            {banner ? (
              <div className={cn("mx-3 mt-3 rounded-xl px-3 py-2 text-xs font-medium", bannerClass)}>
                {banner}
              </div>
            ) : null}
            <NavItems onNavigate={() => setOpen(false)} />
            <AccountFooter onNavigate={() => setOpen(false)} />
          </div>
        </div>
      ) : null}

      {/* Desktop Sticky Sidebar (>= md) */}
      <aside
        className={cn(
          "hidden w-64 shrink-0 flex-col print:hidden md:sticky md:top-0 md:flex md:h-screen md:overflow-y-auto",
          shellClass,
          platform && "ring-1 ring-[#e8a317]/25",
        )}
      >
        <div className="border-b border-white/10 px-5 py-5">
          <p className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg ring-1 ring-white/15",
                platform ? "bg-[#e8a317]/15" : "bg-white",
              )}
            >
              {platform ? (
                <Shield className="size-5 text-[#e8a317]" aria-hidden />
              ) : (
                <img src="/images/bandospot-icon.png" alt="BandoSpot" className="size-6 object-contain" />
              )}
            </span>
            <span>{platform ? "Platform" : "BandoSpot"}</span>
          </p>
          <p className="mt-3 truncate text-sm text-white/80">{organizationName}</p>
        </div>
        {banner ? (
          <div className={cn("mx-4 mt-4 rounded-xl px-3 py-2 text-sm font-medium", bannerClass)}>{banner}</div>
        ) : null}
        <NavItems />
        <AccountFooter />
      </aside>
    </>
  );
}