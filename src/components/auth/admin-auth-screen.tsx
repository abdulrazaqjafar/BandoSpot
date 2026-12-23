import Link from "next/link";
import { ArrowLeft, Shield, Sparkles } from "lucide-react";
import { LoginForm } from "@/components/auth/auth-forms";
import { LanguageSwitch } from "@/components/language-switch";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

export async function AdminLoginScreen({ next }: { next?: string }) {
  const locale = await getLocale();
  const t = messages(locale);
  const isSw = locale === "sw";
  const loginNext = next?.startsWith("/dashboard") ? next : "/dashboard/admin";

  const bullets = isSw
    ? [
        "Wateja, usajili, na kusimamisha mashirika",
        "Foleni ya malipo ya kutoa (payout) na pochi ya PLATFORM",
        "Afya ya site, vifaa, na malipo yaliyokwama",
      ]
    : [
        "Tenants, subscriptions, and suspend/extend access",
        "Payout queue and PLATFORM wallet exposure",
        "Site telemetry and stuck payment reconciliation",
      ];

  return (
    <main className="grid min-h-screen bg-[#eae6f2] text-[#10231f] lg:grid-cols-[0.95fr_1.05fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-linear-to-b from-[#1f1440] via-[#171030] to-[#0f0c1f] px-10 py-10 text-[#f8f4ec] lg:flex">
        <h2 className="relative z-10 flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          <img
            src="/images/bandospot-icon.png"
            alt="BandoSpot"
            className="h-9 w-9 rounded-xl object-contain"
          />
          <span>BandoSpot</span>
        </h2>

        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e8a317]/35 bg-[#352560]/80 px-3 py-1 text-xs font-bold tracking-wider text-[#f8efd6] uppercase">
            <Sparkles className="size-3.5 text-[#e8a317]" />
            <span>{t.auth.adminPortalBadge}</span>
          </div>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white">
            {t.auth.adminLoginTitle}
          </h2>
          <p className="mt-3 text-sm leading-6 text-white/75">{t.auth.adminLoginSubtitle}</p>
          <ul className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-white/85">
            {bullets.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Shield className="mt-0.5 size-4 shrink-0 text-[#e8a317]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 border-t border-white/10 pt-5 text-xs text-white/55">
          bandospot.net/admin · super admin only
        </p>
      </section>

      <section className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="mx-auto w-full max-w-md rounded-3xl border border-[#1f1440]/12 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(31,20,64,0.22)] sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6b4a12] transition hover:text-[#1f1440]"
            >
              <ArrowLeft className="size-3.5" />
              <span>{isSw ? "Nyumbani" : "Home"}</span>
            </Link>
            <LanguageSwitch locale={locale} />
          </div>

          <div className="mb-2 flex items-center gap-2 text-[#6b4a12] lg:hidden">
            <Shield className="size-5" />
            <span className="text-xs font-bold uppercase tracking-wider">{t.auth.adminPortalBadge}</span>
          </div>

          <section className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{t.auth.adminLoginTitle}</h1>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">{t.auth.adminLoginSubtitle}</p>
          </section>

          <LoginForm next={loginNext} adminPortal />

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {t.auth.adminLoginFooter}{" "}
            <Link href="/login" className="font-bold text-[#6b4a12] hover:underline">
              {t.auth.adminLoginTenantLink}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}