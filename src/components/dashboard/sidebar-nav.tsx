"use client";

import {
  ChartColumn,
  CreditCard,
  LayoutDashboard,
  Loader2,
  Package,
  Radio,
  Smartphone,
  Sparkles,
  Ticket,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

const icons: Record<string, LucideIcon> = {
  "/dashboard": LayoutDashboard,
  "/dashboard/sites": Radio,
  "/dashboard/packages": Package,
  "/dashboard/cashiers": Users,
  "/dashboard/vouchers": Ticket,
  "/dashboard/devices": Smartphone,
  "/dashboard/sales": ChartColumn,
  "/dashboard/wallet": Wallet,
  "/dashboard/billing": CreditCard,
  "/dashboard/ai-insights": Sparkles,
};

function PendingMark() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <Loader2 className="ml-auto size-3.5 shrink-0 animate-spin text-[#e8a317]" aria-hidden />;
}

export function SidebarNav({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {links.map((link) => {
        const Icon = icons[link.href] ?? LayoutDashboard;
        const active =
          link.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
              active ? "bg-white/12 font-medium text-white" : "text-white/75 hover:bg-white/8 hover:text-white"
            }`}
          >
            <Icon className="size-4 shrink-0 text-[#e8a317]" />
            <span>{link.label}</span>
            <PendingMark />
          </Link>
        );
      })}
    </nav>
  );
}