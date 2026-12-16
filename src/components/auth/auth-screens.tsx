import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles, Wifi } from "lucide-react";
import { LoginForm, RegisterForm } from "@/components/auth/auth-forms";
import { LanguageSwitch } from "@/components/language-switch";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

const SEP = " \u00B7 ";

function AuthShell({
  title,
  subtitle,
  children,
  footer,
  locale,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  locale: "en" | "sw";
}) {
  const isSw = locale === "sw";
  const highlights = isSw
    ? [
        "Majaribio ya bure kwa siku 7 bila malipo ya awali",
        "Script moja ya MikroTik RouterOS + Captive Portal",
        "Malipo ya moja kwa moja: M-Pesa, Mixx by Yas & Airtel Money",
      ]
    : [
        "7-day free trial with full hotspot features",
        "One-paste MikroTik RouterOS + Captive Portal setup",
        "Instant Mobile Money auto-login & printable vouchers",
      ];

  return (
    <main className="grid min-h-screen bg-[#f4f7f5] text-slate-900 lg:grid-cols-[0.95fr_1.05fr]">
      {/* Left Executive Brand Panel */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#0c2d26] px-10 py-10 text-white lg:flex">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <Link href="/" className="relative z-10 flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-white">
          <img
            src="/images/bandospot-icon.png"
            alt="BandoSpot"
            className="h-9 w-9 rounded-xl object-contain"
          />
          <span>BandoSpot</span>
        </Link>

        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-xs font-bold tracking-wider text-emerald-200 uppercase">
            <Sparkles className="size-3.5" />
            <span>{isSw ? "Jukwaa la Usimamizi wa Hotspot SaaS" : "Hotspot SaaS Control Plane"}</span>
          </div>

          <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-white">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-6 text-emerald-100/80">{subtitle}</p>

          <ul className="mt-7 flex flex-col gap-3 border-t border-white/10 pt-6 text-sm text-emerald-50/90">
            {highlights.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-emerald-200/70">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="size-4 text-emerald-400" />
            <span>
              {isSw
                ? "Ulinzi wa bcrypt & HttpOnly Session"
                : "Protected with bcrypt & HttpOnly sessions"}
            </span>
          </span>
          <span>MikroTik{SEP}Snippe{SEP}TZS</span>
        </div>
      </section>

      {/* Right Form Container */}
      <section className="flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-10">
        <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-900/10 bg-white p-6 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.16)] sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0f6e56] transition hover:text-[#0b5844]"
            >
              <ArrowLeft className="size-3.5" />
              <span>{isSw ? "Nyumbani" : "Home"}</span>
            </Link>
            <LanguageSwitch locale={locale} />
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{title}</h1>
            <p className="mt-1.5 text-sm leading-6 text-slate-600">{subtitle}</p>
          </div>

          {children}

          <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {footer}
          </p>
        </div>
      </section>
    </main>
  );
}

export async function RegisterScreen() {
  const locale = await getLocale();
  const t = messages(locale);
  return (
    <AuthShell
      locale={locale}
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
      footer={
        <>
          {t.auth.registerFooter}{" "}
          <Link href="/login" className="font-bold text-[#0f6e56] hover:underline">
            {t.signIn}
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}

export async function LoginScreen({ next }: { next?: string }) {
  const locale = await getLocale();
  const t = messages(locale);
  return (
    <AuthShell
      locale={locale}
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
      footer={
        <>
          {t.auth.loginFooter}{" "}
          <Link href="/register" className="font-bold text-[#0f6e56] hover:underline">
            {t.startTrial}
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
