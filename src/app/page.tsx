import { Suspense } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Check,
  Cpu,
  HelpCircle,
  Layers,
  MapPin,
  Router,
  ShieldCheck,
  Smartphone,
  Sparkles,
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
    <Suspense fallback={<div className="min-h-screen bg-[#0c2d26]" />}>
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
          icon: MapPin,
          title: "Sajili & Ongeza Eneo (Site)",
          body: "Fungua akaunti ya biashara yako bure kwa siku 7, tengeneza site yako, na panga vifurushi vya muda au data.",
        },
        {
          num: "02",
          icon: Terminal,
          title: "Sanidi MikroTik Kwa Sekunde",
          body: "Nakili script moja ya RouterOS na uweke login.html kwenye MikroTik yako \u2014 Captive Portal na Walled Garden vinajiweka vyenyewe.",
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
          icon: MapPin,
          title: "Register & Add Your Site",
          body: "Start your 7-day free trial, create your hotspot location, and configure hourly, daily, or data packages.",
        },
        {
          num: "02",
          icon: Terminal,
          title: "Configure MikroTik in Seconds",
          body: "Paste one generated RouterOS script and upload login.html \u2014 Captive Portal, RADIUS, and Walled Garden configure automatically.",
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
          a: "Unaweza kuchagua kifurushi kinachoendana na idadi ya maeneo yako na kulipia ili kuendelea kusimamia hotspot zako bila kupoteza data zako.",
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
      icon: Router,
      body: home.mikrotikBody,
      points: home.mikrotikPoints,
    },
    {
      name: home.omadaName,
      kind: home.omadaKind,
      status: home.comingSoon,
      ready: false,
      icon: Wifi,
      body: home.omadaBody,
      points: home.omadaPoints,
    },
    {
      name: home.ruijieName,
      kind: home.ruijieKind,
      status: home.comingSoon,
      ready: false,
      icon: Wifi,
      body: home.ruijieBody,
      points: home.ruijiePoints,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f4f7f5] text-slate-900">
      <div className="relative w-full overflow-hidden bg-[#071713] text-white">
        {/* Background Landscape Image */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <img
            src="/images/kilimanjaro-hero.jpg"
            alt="BandoSpot"
            className="h-full w-full object-cover object-center opacity-95"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#071713]/55 via-[#071713]/25 to-[#071713]/75 sm:bg-gradient-to-r sm:from-[#071713]/80 sm:via-[#071713]/40 sm:to-transparent" />
        </div>

        <header className="relative z-20 border-b border-white/15 bg-[#071713]/45 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6 sm:py-3">
            <Link href="/" className="flex shrink-0 items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-white shadow-xs ring-1 ring-white/20 sm:h-9 sm:w-9 sm:rounded-xl">
                <img
                  src="/images/bandospot-icon.png"
                  alt="BandoSpot"
                  className="h-6 w-6 object-contain sm:h-7 sm:w-7"
                />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)] sm:text-base">
                BandoSpot
              </span>
            </Link>

            <nav className="hidden items-center gap-6 text-sm font-medium text-slate-100 md:flex">
              <a href="#features" className="transition hover:text-emerald-300">
                {isSw ? "Vipengele" : "Features"}
              </a>
              <a href="#how" className="transition hover:text-emerald-300">
                {isSw ? "Mwongozo" : "How It Works"}
              </a>
              <a href="#vifaa" className="transition hover:text-emerald-300">
                {isSw ? "Vifaa" : "Devices"}
              </a>
              <a href="#pricing" className="transition hover:text-emerald-300">
                {isSw ? "Vifurushi & Bei" : "Pricing"}
              </a>
              <a href="#faq" className="transition hover:text-emerald-300">
                FAQ
              </a>
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <div className="scale-90 sm:scale-100">
                <LanguageSwitch locale={locale} />
              </div>
              <Link
                href="/login"
                className="rounded-lg border border-white/25 bg-[#071713]/50 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-white/20 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
              >
                {isSw ? "Ingia" : "Sign in"}
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1 rounded-lg bg-[#0f6e56] px-2.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0b5844] sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-sm"
              >
                <span>{isSw ? "Anza Bure" : "Start free trial"}</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </header>

        <section className="relative z-10 mx-auto grid max-w-6xl items-center gap-6 px-4 py-8 sm:gap-8 sm:px-6 sm:py-14 lg:grid-cols-12 lg:py-16">
          <div className="flex flex-col gap-3.5 sm:gap-5 lg:col-span-7">
            <h1 className="text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.85)] sm:text-5xl sm:leading-[1.12]">
              {home.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)] sm:text-lg">
              {home.body}
            </p>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0f6e56] px-5 text-sm font-bold tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(15,110,86,0.7)] transition-all hover:bg-[#0b5844] active:scale-[0.99] sm:h-12 sm:rounded-2xl sm:px-6"
              >
                {isSw ? "Anza Bure" : "Start free trial"}
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-white/25 bg-[#071713]/55 px-5 text-sm font-bold tracking-wide text-white backdrop-blur-xs transition-all hover:bg-white/15 sm:h-12 sm:rounded-2xl sm:px-6"
              >
                {isSw ? "Ingia Kwenye Akaunti" : "Sign in"}
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-white/15 bg-[#071713]/70 p-4 text-white shadow-[0_20px_50px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xs sm:rounded-3xl sm:p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-white/10 pb-3 sm:pb-4">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                  {isSw ? "Majaribio ya Bure" : "Free Trial"}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-white sm:text-base">
                  {isSw ? "Siku 7 za Majaribio Kamili" : "7 Days Full Access"}
                </p>
              </div>
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300 sm:h-10 sm:w-10 sm:rounded-2xl">
                <ShieldCheck className="size-4 sm:size-5" />
              </span>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-200 sm:mt-3">{home.trialNote}</p>

            <div className="mt-3 divide-y divide-white/10 text-xs sm:mt-4 sm:text-sm">
              <div className="flex items-center justify-between py-2.5 sm:py-3">
                <span className="flex items-center gap-2 font-medium text-slate-100 sm:gap-2.5">
                  <Smartphone className="size-4 text-emerald-300" /> Mobile Money Auto-Login
                </span>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 sm:text-xs">
                  Ready
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5 sm:py-3">
                <span className="flex items-center gap-2 font-medium text-slate-100 sm:gap-2.5">
                  <Ticket className="size-4 text-emerald-300" /> Cash Vouchers & Print
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-200 sm:text-xs">A4 / Thermal</span>
              </div>
              <div className="flex items-center justify-between py-2.5 sm:py-3">
                <span className="flex items-center gap-2 font-medium text-slate-100 sm:gap-2.5">
                  <Activity className="size-4 text-emerald-300" /> Live Sessions & Telemetry
                </span>
                <span className="font-mono text-[11px] font-bold text-slate-200 sm:text-xs">MikroTik</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-12 sm:gap-20 sm:px-6 sm:py-16">

        <section id="features" className="flex flex-col gap-6">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#0f6e56] uppercase">
              {isSw ? "Uwezo wa Mfumo" : "Platform Capabilities"}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {home.offerTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {home.offerBody}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {home.offers.map((item, idx) => {
              const Icon = offerIcons[idx % offerIcons.length];
              return (
                <article
                  key={item.title}
                  className="flex flex-col gap-3 rounded-3xl border border-slate-900/8 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#0f6e56] ring-1 ring-emerald-600/15">
                    <Icon className="size-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{item.body}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section id="how-it-works" className="rounded-3xl border border-slate-900/8 bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6">
            <p className="text-xs font-bold tracking-widest text-[#0f6e56] uppercase">
              {isSw ? "Jinsi Inavyofanya Kazi" : "How It Works"}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
              {isSw ? "Weka Hotspot Hewani Kwa Hatua 3" : "Launch Your Hotspot in 3 Steps"}
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.num}
                  className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-[#f8faf9] p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0f6e56] text-white">
                      <Icon className="size-4" />
                    </span>
                    <span className="font-mono text-xs font-extrabold text-slate-400">
                      {step.num}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{step.body}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="flex flex-col gap-6">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#0f6e56] uppercase">
              {isSw ? "Vifaa Vinavyoungwa Mkono" : "Hardware Compatibility"}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {home.devicesTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {home.devicesBody}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {devices.map((dev) => {
              const Icon = dev.icon;
              return (
                <article
                  key={dev.name}
                  className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-900/8 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-[#0f6e56]">
                        <Icon className="size-5" />
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          dev.ready
                            ? "bg-emerald-50 text-[#0f6e56] ring-1 ring-emerald-600/20"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {dev.status}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-extrabold text-slate-900">{dev.name}</h3>
                      <p className="text-xs font-semibold text-slate-500">{dev.kind}</p>
                    </div>
                    <p className="text-sm leading-relaxed text-slate-600">{dev.body}</p>
                  </div>

                  <ul className="flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs font-medium text-slate-700">
                    {dev.points.map((pt) => (
                      <li key={pt} className="flex items-center gap-2">
                        <Check className="size-3.5 shrink-0 text-[#0f6e56]" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </section>

        <section id="pricing" className="flex flex-col gap-6">
          <div>
            <p className="text-xs font-bold tracking-widest text-[#0f6e56] uppercase">
              {isSw ? "Vifurushi vya Biashara" : "Transparent Pricing"}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {home.plansTitle}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {home.plansBody}
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {SAAS_PLANS.map((plan) => (
              <article
                key={plan.id}
                className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-900/10 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-xl font-extrabold text-slate-900">{plan.name}</h3>
                    <span className="font-mono text-lg font-extrabold text-[#0f6e56]">
                      {formatPlanPrice(plan.priceTzs, locale)}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-600">{plan.summary}</p>
                  <ul className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3 text-xs font-medium text-slate-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-center gap-2">
                        <Check className="size-3.5 shrink-0 text-[#0f6e56]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href="/register"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#0f6e56] px-4 text-sm font-bold text-white transition hover:bg-[#0b5844]"
                >
                  <span>{t.startTrial}</span>
                  <ArrowRight className="size-4" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section id="faq" className="flex flex-col gap-5">
          <div className="flex items-center gap-2">
            <HelpCircle className="size-5 text-[#0f6e56]" />
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {isSw ? "Maswali Yanayoulizwa Mara Kwa Mara" : "Frequently Asked Questions"}
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {faqs.map((item) => (
              <article
                key={item.q}
                className="rounded-2xl border border-slate-900/8 bg-white p-5 shadow-xs"
              >
                <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.a}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        BandoSpot Hotspot Platform \u00B7 Dar es Salaam
      </footer>
    </div>
  );
}
