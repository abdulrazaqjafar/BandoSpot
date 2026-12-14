import Link from "next/link";
import { ArrowLeft, ShieldCheck, Wifi } from "lucide-react";
import { LoginForm, RegisterForm } from "@/components/auth/auth-forms";
import { LanguageSwitch } from "@/components/language-switch";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";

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

  return (
    <main className="grid min-h-screen bg-[#f4f1ea] lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden flex-col justify-between bg-[#10231f] px-10 py-10 text-[#f4f1ea] lg:flex">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white">
          <span className="flex size-9 items-center justify-center rounded-xl bg-[#e8a317] text-[#10231f]">
            <Wifi className="size-5 stroke-[2.4]" />
          </span>
          <span>BandoSpot</span>
        </Link>

        <div>
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-[#e8a317]">bandospot.net</p>
          <p className="mt-3 max-w-sm text-3xl font-semibold tracking-tight">{title}</p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-[#f4f1ea]/85">{subtitle}</p>

          <div className="mt-8 inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-[#f4f1ea]/80">
            <ShieldCheck className="size-4 shrink-0 text-[#e8a317]" />
            <span>
              {isSw
                ? "Ulinzi wa bcrypt & kikao kilichosimbwa (HttpOnly Session)"
                : "Protected with bcrypt hashing & encrypted HttpOnly sessions"}
            </span>
          </div>
        </div>

        <p className="text-sm text-white/60">MikroTik • Snippe • TZS</p>
      </section>

      <section className="flex items-center justify-center px-4 py-12">
        <div className="panel w-full max-w-md p-8">
          <div className="mb-4 flex items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0f6e56] hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              <span>{isSw ? "Nyumbani" : "Home"}</span>
            </Link>
            <LanguageSwitch locale={locale} />
          </div>

          <h1 className="mt-2 text-2xl font-semibold text-[#10231f]">{title}</h1>
          <p className="mt-1 mb-6 text-sm leading-6 text-[#243833]">{subtitle}</p>
          {children}
          <p className="mt-6 text-sm text-[#243833]">{footer}</p>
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
          <Link href="/login" className="font-semibold text-[#0f6e56]">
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
          <Link href="/register" className="font-semibold text-[#0f6e56]">
            {t.startTrial}
          </Link>
        </>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
