import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  HelpCircle,
  MapPin,
  Router,
  ShieldCheck,
  Smartphone,
  Terminal,
  Ticket,
  Users,
  Wallet,
  Wifi,
} from "lucide-react";
import { LanguageSwitch } from "@/components/language-switch";
import { messages } from "@/lib/i18n";
import { getLocale } from "@/lib/locale";
import { formatPlanPrice, SAAS_PLANS } from "@/lib/plans";

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#10231f]" />}>
      <HomePage />
    </Suspense>
  );
}

async function HomePage() {
  const locale = await getLocale();
  const t = messages(locale);
  const home = t.home;
  const isSw = locale === "sw";

  const offerIcons = [Router, Smartphone, Ticket, Users, Activity];

  const steps = isSw
    ? [
        {
          num: "01",
          icon: Router,
          title: "Sajili & Ongeza Eneo (Site)",
          body: "Fungua akaunti ya biashara yako bure kwa siku 7, tengeneza site yako, na panga vifurushi vya muda au data.",
        },
        {
          num: "02",
          icon: Terminal,
          title: "Sanidi MikroTik Kwa Sekunde",
          body: "Nakili script moja ya RouterOS na uweke login.html kwenye MikroTik yako — Captive Portal na Walled Garden vinajiweka vyenyewe.",
        },
        {
          num: "03",
          icon: Wallet,
          title: "Uza Kwa Simu & Pesa Taslimu",
          body: "Wateja wanalipa wenyewe kupitia M-Pesa, Mixx by Yas, au Airtel Money, au wananunua vocha kwa keshia wako.",
        },
      ]
    : [
        {
          num: "01",
          icon: Router,
          title: "Register & Add Your Site",
          body: "Start your 7-day free trial, create your hotspot location, and configure hourly, daily, or data packages.",
        },
        {
          num: "02",
          icon: Terminal,
          title: "Configure MikroTik in Seconds",
          body: "Paste one generated RouterOS script and upload login.html — Captive Portal, RADIUS, and Walled Garden configure automatically.",
        },
        {
          num: "03",
          icon: Wallet,
          title: "Collect Mobile Money & Cash",
          body: "Guests pay directly on the portal via M-Pesa, Mixx by Yas, or Airtel Money, or buy printed vouchers from your cashier.",
        },
      ];

  const faqs = isSw
    ? [
        {
          q: "Mteja akilipa kwa simu anaunganishwa na intaneti baada ya muda gani?",
          a: "Papo hapo. Mara tu mteja anapoweka PIN ya M-Pesa, Mixx by Yas, au Airtel Money, Snippe hutuma uthibitisho na BandoSpot humfungulia intaneti moja kwa moja bila kuhitaji msaada wa keshia.",
        },
        {
          q: "Je, mteja anaweza kushare Wi-Fi na simu au kompyuta nyingine?",
          a: "Hapana. BandoSpot inaweka ulinzi wa TTL=1 na MAC Binding kwenye MikroTik yako, hivyo kifurushi kinatumika kwenye kifaa kimoja tu kilicholipia.",
        },
        {
          q: "Je, naweza kusimamia maeneo (sites) zaidi ya moja?",
          a: "Ndiyo. Unaweza kuongeza maeneo mengi chini ya akaunti moja na kumpangia kila keshia asimamie eneo lake pekee bila kuona mapato ya maeneo mengine.",
        },
        {
          q: "Nini kinatokea baada ya siku 7 za majaribio ya bure kuisha?",
          a: "Unaweza kuchagua kifurushi kinachoendana na idadi ya maeneo yako (Starter au Pro) na kulipia ili kuendelea kusimamia hotspot zako bila kupoteza data zako.",
        },
      ]
    : [
        {
          q: "How fast does a customer get online after paying via Mobile Money?",
          a: "Instantly. As soon as the user confirms the M-Pesa, Mixx by Yas, or Airtel Money prompt, Snippe notifies BandoSpot and internet access activates automatically.",
        },
        {
          q: "Can a user share their active Wi-Fi session with other devices?",
          a: "No. BandoSpot enforces TTL=1 packet rules and MAC address binding on your MikroTik router so each paid session stays locked to one device.",
        },
        {
          q: "Can I manage multiple hotspot locations and cashiers?",
          a: "Yes. Manage multiple MikroTik sites under one organization and assign each cashier strictly to their designated site.",
        },
        {
          q: "What happens after the 7-day free trial ends?",
          a: "Simply choose a monthly SaaS plan that fits your site count to keep all your hotspot portals and automated billing active.",
        },
      ];

  const devices = [
    {
      name: home.mikrotikName,
      kind: home.mikrotikKind,
      status: home.ready,
      ready: true,
      body: home.mikrotikBody,
      points: home.mikrotikPoints,
    },
    {
      name: home.omadaName,
      kind: home.omadaKind,
      status: home.comingSoon,
      ready: false,
      body: home.omadaBody,
      points: home.omadaPoints,
    },
    {
      name: home.ruijieName,
      kind: home.ruijieKind,
      status: home.comingSoon,
      ready: false,
      body: home.ruijieBody,
      points: home.ruijiePoints,
    },
  ];

  return (
    <main className="flex flex-1 flex-col bg-[#f4f1ea] text-[#10231f]">
      {/* HERO SECTION WITH ASKARI MONUMENT (POSTA, DAR ES SALAAM) */}
      <section className="relative overflow-hidden bg-[#10231f] text-[#f4f1ea]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-no-repeat opacity-75"
          style={{
            backgroundImage: "url('/images/dar-posta-hero.jpg')",
            backgroundPosition: "60% 0%",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#10231f] via-[#10231f]/80 to-[#10231f]/25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#10231f] via-transparent to-transparent"
        />

        {/* Header */}
        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 border-b border-white/10 px-6 py-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#e8a317] text-[#10231f]">
              <Wifi className="size-5 stroke-[2.4]" />
            </span>
            <span className="text-lg font-bold tracking-tight text-white">BandoSpot</span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#f4f1ea]/80 md:flex">
            <a href="#features" className="transition hover:text-white">
              {isSw ? "Uwezo" : "Features"}
            </a>
            <a href="#how-it-works" className="transition hover:text-white">
              {isSw ? "Inavyofanya Kazi" : "How It Works"}
            </a>
            <a href="#pricing" className="transition hover:text-white">
              {isSw ? "Bei" : "Pricing"}
            </a>
            <a href="#faq" className="transition hover:text-white">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <LanguageSwitch locale={locale} tone="dark" />
            <Link
              href="/login"
              className="rounded-full border border-white/20 bg-white/5 px-4 py-2 text-sm font-semibold text-[#e8a317] transition hover:bg-white/10"
            >
              {t.signIn}
            </Link>
          </div>
        </header>

        {/* Hero Grid */}
        <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-10 px-6 py-20 lg:grid-cols-[1.35fr_0.85fr] lg:items-center lg:py-24">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#e8a317]/35 bg-[#e8a317]/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#e8a317]">
              <MapPin className="size-3.5" />
              <span>{home.eyebrow} • Dar es Salaam</span>
            </div>

            <h1 className="mt-5 max-w-xl text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
              {home.title}
            </h1>

            <p className="mt-5 max-w-lg text-base leading-7 text-[#f4f1ea]/90 sm:text-lg">
              {home.body}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-[#e8a317] px-6 py-3.5 text-sm font-bold text-[#10231f] shadow-lg transition hover:bg-[#f0b12b]"
              >
                <span>{t.startTrial}</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-white/25 bg-[#10231f]/60 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t.signIn}
              </Link>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-white/10 pt-6 text-xs font-medium text-[#f4f1ea]/80">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-[#e8a317]" />
                <span>MikroTik RouterOS v6 & v7</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="size-4 text-[#e8a317]" />
                <span>M-Pesa • Mixx by Yas • Airtel Money</span>
              </span>
            </div>
          </div>

          {/* Right Status Card */}
          <div className="rounded-3xl border border-white/15 bg-[#10231f]/75 p-6 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#e8a317]">
                {isSw ? "Majaribio ya Bure" : "7-Day Free Trial"}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0f6e56]/30 px-2.5 py-1 text-xs font-medium text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                {isSw ? "Mfumo Uko Tayari" : "System Ready"}
              </span>
            </div>

            <p className="mt-4 text-sm leading-6 text-[#f4f1ea]/95">{home.trialNote}</p>

            <div className="mt-5 space-y-2.5 rounded-2xl border border-white/10 bg-black/20 p-4 text-xs text-[#f4f1ea]/85">
              <div className="flex items-center justify-between">
                <span className="text-white/60">Captive Portal</span>
                <span className="font-semibold text-white">Auto-Redirect & Vouchers</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Mobile Money</span>
                <span className="font-semibold text-[#e8a317]">Snippe Instant Push</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-white/60">Anti-Sharing</span>
                <span className="font-semibold text-white">TTL=1 + MAC Binding</span>
              </div>
            </div>

            <Link
              href="/register"
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#e8a317] hover:text-[#10231f]"
            >
              <span>{t.startTrial}</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="mx-auto w-full max-w-6xl px-6 py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0f6e56]">
            {isSw ? "Uwezo wa Mfumo" : "Platform Capabilities"}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10231f] sm:text-4xl">
            {home.offerTitle}
          </h2>
          <p className="mt-3 text-base leading-7 text-[#243833]">{home.offerBody}</p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {home.offers.map((item, index) => {
            const Icon = offerIcons[index % offerIcons.length];
            const isLastWide = index === home.offers.length - 1 && home.offers.length % 3 === 2;
            const cardClass = isLastWide
              ? "group rounded-2xl border border-[#10231f]/10 bg-white p-6 shadow-sm transition hover:border-[#0f6e56]/40 hover:shadow-md lg:col-span-2"
              : "group rounded-2xl border border-[#10231f]/10 bg-white p-6 shadow-sm transition hover:border-[#0f6e56]/40 hover:shadow-md";

            return (
              <article key={item.title} className={cardClass}>
                <div className="flex items-center justify-between">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-[#0f6e56]/10 text-[#0f6e56] transition group-hover:bg-[#0f6e56] group-hover:text-white">
                    <Icon className="size-5" />
                  </span>
                  <span className="text-xs font-bold tracking-[0.16em] text-[#0f6e56]/80">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-[#10231f]">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#243833]">{item.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="border-t border-[#10231f]/10 bg-white">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0f6e56]">
              {isSw ? "Hatua 3 Rahisi" : "Quick Onboarding"}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10231f] sm:text-4xl">
              {isSw ? "Jinsi BandoSpot Inavyofanya Kazi" : "How BandoSpot Works"}
            </h2>
            <p className="mt-3 text-[#243833]">
              {isSw
                ? "Kutoka kuunganisha router yako hadi kuanza kupokea malipo ya wateja ndani ya dakika chache."
                : "Go from a blank MikroTik router to automated mobile money Wi-Fi sales in minutes."}
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {steps.map((step) => {
              const StepIcon = step.icon;
              return (
                <article
                  key={step.num}
                  className="relative rounded-2xl border border-[#10231f]/10 bg-[#f4f1ea] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-[#10231f] text-[#e8a317]">
                      <StepIcon className="size-5" />
                    </span>
                    <span className="text-2xl font-extrabold text-[#10231f]/15">{step.num}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#10231f]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-[#243833]">{step.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* DEVICES SECTION */}
      <section className="border-y border-[#10231f]/10 bg-[#f7f4ee]">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0f6e56]">
              {isSw ? "Vifaa Vinavyoungwa Mkono" : "Hardware Compatibility"}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10231f] sm:text-4xl">
              {home.devicesTitle}
            </h2>
            <p className="mt-3 text-[#243833]">{home.devicesBody}</p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {devices.map((device) => {
              const deviceCardClass = device.ready
                ? "flex flex-col rounded-2xl border border-[#0f6e56]/40 bg-white p-6 shadow-sm ring-1 ring-[#0f6e56]/15"
                : "flex flex-col rounded-2xl border border-[#10231f]/10 bg-white p-6 shadow-sm";
              const badgeClass = device.ready
                ? "rounded-full bg-[#0f6e56] px-3 py-1 text-xs font-semibold text-white"
                : "rounded-full bg-[#e8a317]/20 px-3 py-1 text-xs font-semibold text-[#6b4a12]";

              return (
                <article key={device.name} className={deviceCardClass}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-bold text-[#10231f]">{device.name}</h3>
                      <p className="text-sm text-[#3e524c]">{device.kind}</p>
                    </div>
                    <span className={badgeClass}>{device.status}</span>
                  </div>
                  <p className="mt-4 text-sm leading-6 text-[#243833]">{device.body}</p>
                  <ul className="mt-5 flex flex-col gap-2 border-t border-[#10231f]/10 pt-4 text-sm text-[#10231f]">
                    {device.points.map((point) => (
                      <li key={point} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-[#0f6e56]" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0f6e56]">
              {isSw ? "Vifurushi vya Biashara" : "Transparent Pricing"}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10231f] sm:text-4xl">
              {home.plansTitle}
            </h2>
            <p className="mt-2 text-[#243833]">{home.plansBody}</p>
          </div>

          <p className="mt-6 max-w-3xl rounded-2xl border border-[#e8a317]/30 bg-[#f8efe0] px-5 py-4 text-sm leading-6 text-[#6b4a12]">
            {home.trialNote}
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {SAAS_PLANS.map((plan) => {
              const copy = t.plans[plan.id];
              const planClass = plan.popular
                ? "flex flex-col justify-between rounded-2xl border border-[#0f6e56] bg-[#f4f1ea] p-6 ring-1 ring-[#0f6e56]/25 transition hover:shadow-md"
                : "flex flex-col justify-between rounded-2xl border border-[#10231f]/10 bg-[#f4f1ea] p-6 transition hover:shadow-md";
              const ctaClass = plan.popular
                ? "mt-8 inline-flex w-full items-center justify-center rounded-xl bg-[#10231f] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0f6e56]"
                : "mt-8 inline-flex w-full items-center justify-center rounded-xl border border-[#10231f]/20 bg-white px-5 py-3 text-sm font-bold text-[#10231f] transition hover:border-[#10231f]";

              return (
                <article key={plan.id} className={planClass}>
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="text-xl font-bold text-[#10231f]">{plan.name}</h3>
                      {plan.popular ? (
                        <span className="rounded-full bg-[#e8a317] px-3 py-1 text-xs font-bold text-[#10231f]">
                          {t.billing.popular}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-3 text-2xl font-bold text-[#0f6e56]">
                      {formatPlanPrice(plan.priceTzs, locale)}
                    </p>
                    <p className="mt-1.5 text-sm font-medium text-[#243833]">{copy.summary}</p>
                    <ul className="mt-6 flex flex-col gap-2.5 border-t border-[#10231f]/10 pt-5 text-sm">
                      {copy.features.map((feature) => (
                        <li key={feature} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 size-4 shrink-0 text-[#0f6e56]" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link href="/register" className={ctaClass}>
                    {t.startTrial}
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="border-t border-[#10231f]/10 bg-[#f4f1ea]">
        <div className="mx-auto w-full max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#0f6e56]">
              {isSw ? "Maswali ya Mara kwa Mara" : "Common Questions"}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#10231f] sm:text-4xl">
              {isSw ? "Mambo Muhimu Kujua" : "Frequently Asked Questions"}
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {faqs.map((faq) => (
              <article
                key={faq.q}
                className="rounded-2xl border border-[#10231f]/10 bg-white p-6 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <HelpCircle className="mt-0.5 size-5 shrink-0 text-[#0f6e56]" />
                  <div>
                    <h3 className="text-base font-bold text-[#10231f]">{faq.q}</h3>
                    <p className="mt-2 text-sm leading-6 text-[#243833]">{faq.a}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* BOTTOM CTA BANNER */}
      <section className="bg-[#10231f] text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-6 py-16 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {isSw
                ? "Uko tayari kuendesha biashara yako ya Wi-Fi kisasa?"
                : "Ready to automate your Wi-Fi hotspot business?"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-[#f4f1ea]/80">
              {isSw
                ? "Anza majaribio yako ya bure kwa siku 7 leo. Hakuna gharama za awali."
                : "Start your 7-day free trial today and connect your first MikroTik router in minutes."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-full bg-[#e8a317] px-6 py-3.5 text-sm font-bold text-[#10231f] transition hover:bg-[#f0b12b]"
            >
              <span>{t.startTrial}</span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="rounded-full border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              {t.signIn}
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-white/10 bg-[#10231f] text-[#f4f1ea]/80">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm sm:flex-row">
          <div className="flex items-center gap-2 font-semibold text-white">
            <Wifi className="size-4 text-[#e8a317]" />
            <span>BandoSpot</span>
            <span className="text-white/40">•</span>
            <span className="font-normal text-white/60">Dar es Salaam, Tanzania</span>
          </div>
          <div className="flex items-center gap-6 text-xs">
            <Link href="/login" className="hover:text-[#e8a317]">
              {t.signIn}
            </Link>
            <Link href="/register" className="hover:text-[#e8a317]">
              {t.startTrial}
            </Link>
            <span className="text-white/50">© 2026 BandoSpot</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
