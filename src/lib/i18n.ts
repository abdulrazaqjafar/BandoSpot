export const LOCALE_COOKIE = "bandospot_lang";
export type Locale = "en" | "sw";

export function parseLocale(value: string | undefined | null): Locale {
  return value === "sw" ? "sw" : "en";
}

export function localeFromCookieHeader(header: string | null) {
  const match = header?.match(/(?:^|; )bandospot_lang=(en|sw)/);
  return parseLocale(match?.[1]);
}

const en = {
  loading: "Loading…",
  loadingPage: "Loading page…",
  signIn: "Sign in",
  signOut: "Sign out",
  startTrial: "Start free trial",
  owner: "Owner",
  cashier: "Cashier",
  trialBanner: (days: number) => `Trial: ${days} ${days === 1 ? "day" : "days"} left`,
  subscriptionActive: "Subscription active",
  trialEnded: "Trial ended",
  subscriptionInactive: "Subscription inactive",
  nav: {
    overview: "Overview",
    sites: "Sites",
    packages: "Packages",
    cashiers: "Cashiers",
    vouchers: "Vouchers",
    devices: "Devices",
    sales: "Sales",
    billing: "Billing",
    insights: "AI Insights",
  },
  home: {
    eyebrow: "bandospot.net",
    title: "Hotspot sites and cashiers, ready for MikroTik.",
    body: "Register an organization, start a 7-day trial, then add sites and assign each cashier to one location.",
    devicesTitle: "Devices we support",
    devicesBody: "Start on MikroTik today. Omada and Ruijie are next on the roadmap.",
    ready: "Ready",
    comingSoon: "Coming soon",
    plansTitle: "Subscriptions",
    plansBody: "Monthly pricing · sites included per plan",
    trialNote:
      "Every new organization starts with 7 days free. After the trial, pay a plan so your sites stay under management. If the subscription is not paid, every site stays off until payment is confirmed.",
    offerTitle: "Everything you need to run Wi-Fi",
    offerBody:
      "From a MikroTik setup script to prepaid vouchers and live collections. Built for Tanzanian hotspot businesses and venue operators.",
    offers: [
      {
        title: "MikroTik setup",
        body: "Copy one RouterOS script. Hotspot RADIUS, the BandoSpot login page, and the walled garden are prepared for that site.",
      },
      {
        title: "Snippe mobile money",
        body: "Guests pay by phone on the captive portal. A confirmed Snippe payment opens access and records the sale.",
      },
      {
        title: "Hotspot vouchers",
        body: "Cashiers print cash vouchers. Guests can also buy a package themselves and connect from the same portal.",
      },
      {
        title: "Owners and cashiers",
        body: "Each business is its own organization. A cashier only opens the one site the owner assigns.",
      },
      {
        title: "Live view",
        body: "See who is online, cash and Snippe collections, and capacity or client warnings on one dashboard.",
      },
    ],
    mikrotikName: "MikroTik",
    mikrotikKind: "RouterOS Integration",
    mikrotikBody:
      "Transform your MikroTik infrastructure with cloud RADIUS, automated billing, and seamless PPPoE and hotspot voucher management.",
    mikrotikPoints: ["Cloud User Management", "PPPoE Automation", "Bandwidth Management", "Voucher Portal"],
    omadaName: "TP-Link Omada",
    omadaKind: "SDN Controller",
    omadaBody:
      "Connect controller-managed Omada gateways and access points to BandoSpot with external RADIUS authentication, captive-portal billing, and voucher management.",
    omadaPoints: ["Omada Gateways & APs", "RADIUS Portal", "Payment Gateway", "Voucher Management"],
    ruijieName: "Ruijie",
    ruijieKind: "Enterprise WiFi",
    ruijieBody:
      "Enhance your Ruijie network with advanced captive portals, detailed analytics, and enterprise-grade user management.",
    ruijiePoints: ["Cloud Integration", "Captive Portal", "Enterprise Analytics"],
  },
  auth: {
    registerTitle: "Open your hotspot business",
    registerSubtitle: "Registration creates an owner account and a 7-day trial.",
    registerFooter: "Already registered?",
    loginTitle: "Welcome back",
    loginSubtitle: "Owners manage every site. Cashiers see only the site they are assigned.",
    loginFooter: "New organization?",
    organization: "Organization",
    name: "Your name",
    email: "Email",
    password: "Password",
    wait: "Please wait…",
    startTrialButton: "Start 7-day trial",
  },
  overview: {
    title: "Overview",
    owner: (name: string) => `${name} at a glance.`,
    cashier: "Your assigned site at a glance.",
    sites: "Sites",
    clients: "Active clients",
    alerts: "Open alerts",
  },
  health: {
    label: "AI health",
    open: "Open insights",
    openCount: (count: number) => `${count} open`,
  },
  billing: {
    title: "Subscriptions",
    body: "Monthly pricing · sites included per plan",
    expired: "This account needs a plan before the paid period can continue.",
    activeUntil: (plan: string, when: string) => `${plan} until ${when}.`,
    active: (plan: string) => `${plan}.`,
    trialEnds: (left: string, when: string) => `${left}. Trial ends ${when}.`,
    sites: (count: number) => `${count} ${count === 1 ? "site" : "sites"}`,
    payTitle: "Pay with mobile money",
    payBody:
      "Choose a plan above, then enter a 07 or 06 number. A confirmed payment adds 30 days. Time already left on the current subscription is kept.",
    phone: "Tanzanian phone",
    pay: "Pay now",
    sending: "Sending prompt…",
    popular: "Popular",
  },
  plans: {
    NGORONGORO: {
      summary: "1 site",
      features: ["1 hotspot site", "Cash vouchers + portal", "MikroTik script"],
    },
    SERENGETI: {
      summary: "3 sites",
      features: ["Up to 3 sites", "Analytics dashboard", "Bulk voucher printing"],
    },
    MIKUMI: {
      summary: "7 sites",
      features: ["Up to 7 sites", "Multi-site analytics", "RADIUS PoD disconnect"],
    },
    KILIMANJARO: {
      summary: "15 sites",
      features: ["Up to 15 sites", "All Serengeti + Mikumi features", "Dedicated success check-ins"],
    },
  },
  portal: {
    buy: "Buy access",
    voucher: "Use voucher",
    noPackages: "This site has no packages yet.",
    phone: "Phone number",
    pay: "Pay by phone",
    waitingPay: "Waiting for payment…",
    voucherCode: "Voucher code",
    enter: "Connect",
    checking: "Checking…",
    connectWifi: "Connect to Wi-Fi",
    payStarted: "Confirm the prompt on your phone. You will be connected automatically.",
    connecting: "Payment is complete. Connecting you to Wi-Fi…",
    connectingVoucher: "Voucher accepted. Connecting you to Wi-Fi…",
    payDoneNoLink: (code: string) =>
      `Payment is complete. Your code is ${code}. Tap Connect to Wi-Fi if the browser does not continue.`,
    payFailed: "Payment was not completed.",
    payTimeout: "Payment timed out. If you already paid, try again.",
    voucherRejected: "Voucher was not accepted.",
    voucherNoLink: (code: string) =>
      `Voucher ${code} is confirmed. Tap Connect to Wi-Fi if the browser does not continue.`,
  },
  ai: {
    nearCapacity: (site: string) => `${site} is near capacity`,
    needsAttention: (device: string) => `${device} needs attention`,
    capacity: (site: string, percent: number, limit: number, active: number, hardware: string) =>
      `${site} is at ${percent}% of its recommended ${limit} clients (${active} online). Add ${hardware} so every client keeps the same high speed.`,
    issue: (device: string, mac: string, ip: string, site: string, detail: string) =>
      `${device} (${mac}, ${ip}) at ${site} is unstable: ${detail}. Check the signal or move this client closer to the access point.`,
    latency: (ms: number) => `${ms} ms latency`,
    drops: (count: number) => `${count} connection drops`,
    and: "and",
    empty: "Add a site and BandoSpot will watch capacity and client health.",
    healthy: (count: number) =>
      count === 1
        ? "The site is under 80% capacity with no high latency or repeated drops. Clients are enjoying smooth access."
        : `All ${count} sites are under 80% capacity with no high latency or repeated drops. Clients are enjoying smooth access.`,
    issues: (count: number) =>
      count === 1 ? "1 issue needs a look." : `${count} issues need a look.`,
    smooth: "Client connections look smooth.",
    attention: (count: number) =>
      count === 1 ? "1 client connection needs attention." : `${count} client connections need attention.`,
    capacityWarning: "Capacity warning",
    clientIssue: "Client issue",
    ofLimit: (percent: number) => `${percent}% of the recommended limit.`,
    active: (active: number, limit: number) => `${active} / ${limit} active`,
    noSitesOwner: "Create a site to start capacity and client checks.",
    noSitesCashier: "No site is assigned to this cashier.",
    noAlerts: "No capacity or client warnings. Clients are enjoying smooth access.",
    alerts: "Alerts",
    run: "Run Live Diagnostic",
    markRead: "Mark as Read",
    saving: "Saving…",
    checking: "Checking…",
    read: "Read",
  },
  profile: {
    title: "Profile",
    body: "Your sign-in details for this organization.",
    organization: "Organization",
    role: "Role",
    email: "Email",
    name: "Name",
    passwordTitle: "Change password",
    passwordBody: "Enter the password you use now, then choose a new one with at least 8 characters.",
    current: "Current password",
    next: "New password",
    save: "Save password",
    saved: "Password updated.",
    wrong: "The current password is not correct.",
    cashierTitle: "Your account is managed by the owner",
    cashierBody:
      "A cashier cannot change this name, email, or password. Ask the site owner to update the account.",
    resetTitle: "Set a new password",
    resetBody: "Only the owner can change a cashier account.",
    reset: "Update password",
    resetSaved: "Cashier password updated.",
  },
};

const sw: typeof en = {
  loading: "Inapakia…",
  loadingPage: "Inapakia ukurasa…",
  signIn: "Ingia",
  signOut: "Toka",
  startTrial: "Anza majaribio bure",
  owner: "Mmiliki",
  cashier: "Mhudumu",
  trialBanner: (days: number) => `Majaribio: siku ${days} zimebaki`,
  subscriptionActive: "Usajili unaendelea",
  trialEnded: "Majaribio yameisha",
  subscriptionInactive: "Usajili haujaanzishwa",
  nav: {
    overview: "Muhtasari",
    sites: "Site",
    packages: "Vifurushi",
    cashiers: "Wahudumu",
    vouchers: "Vocha",
    devices: "Vifaa",
    sales: "Mauzo",
    billing: "Malipo",
    insights: "Maarifa ya AI",
  },
  home: {
    eyebrow: "bandospot.net",
    title: "Site za hotspot na wahudumu, tayari kwa MikroTik.",
    body: "Sajili shirika, anza majaribio ya siku 7, kisha ongeza site na umpe kila mhudumu eneo moja.",
    devicesTitle: "Vifaa tunavyoviunga mkono",
    devicesBody: "Anza na MikroTik leo. Omada na Ruijie vinakuja kwenye mpango.",
    ready: "Tayari",
    comingSoon: "Kinakuja",
    plansTitle: "Usajili",
    plansBody: "Bei ya mwezi · site zinazojumuishwa kwa kila mpango",
    trialNote:
      "Kila shirika jipya linaanza na siku 7 bure. Majaribio yakisha, lipa mpango ili site ziendelee kusimamiwa. Usajili usipolipwa, site zote zinazimwa hadi malipo yathibitishwe.",
    offerTitle: "Unachohitaji kuendesha Wi-Fi",
    offerBody:
      "Kutoka script ya kuweka MikroTik hadi vocha za malipo ya awali na makusanyo ya moja kwa moja. Imejengwa kwa biashara za hotspot na waendeshaji wa kumbi nchini Tanzania.",
    offers: [
      {
        title: "Uwekaji wa MikroTik",
        body: "Nakili script moja ya RouterOS. RADIUS ya hotspot, ukurasa wa kuingia wa BandoSpot, na walled garden vinatayarishwa kwa site hiyo.",
      },
      {
        title: "Pesa ya simu ya Snippe",
        body: "Mgeni hulipa kwa simu kwenye lango la kuingia. Malipo yaliyothibitishwa ya Snippe hufungua intaneti na kurekodi mauzo.",
      },
      {
        title: "Vocha za hotspot",
        body: "Mhudumu huchapisha vocha za taslimu. Mgeni anaweza pia kununua kifurushi mwenyewe na kuingia kutoka lango hilohilo.",
      },
      {
        title: "Mmiliki na wahudumu",
        body: "Kila biashara ni shirika lake. Mhudumu hufungua site moja tu aliyopangiwa na mmiliki.",
      },
      {
        title: "Mwonekano wa moja kwa moja",
        body: "Ona waliopo hewani, makusanyo ya taslimu na Snippe, na maonyo ya uwezo au ya wateja kwenye dashibodi moja.",
      },
    ],
    mikrotikName: "MikroTik",
    mikrotikKind: "Muunganisho wa RouterOS",
    mikrotikBody:
      "Tumia mtandao wako wa MikroTik na RADIUS ya wingu, malipo ya kiotomatiki, na usimamizi wa PPPoE na vocha za hotspot.",
    mikrotikPoints: ["Usimamizi wa watumiaji wingu", "Otomatiki ya PPPoE", "Usimamizi wa kasi", "Lango la vocha"],
    omadaName: "TP-Link Omada",
    omadaKind: "Kidhibiti cha SDN",
    omadaBody:
      "Unganisha lango na vituo vya Omada vinavyosimamiwa na kidhibiti kwenye BandoSpot kwa RADIUS, malipo ya lango la kuingia, na usimamizi wa vocha.",
    omadaPoints: ["Lango na vituo vya Omada", "Lango la RADIUS", "Malipo", "Usimamizi wa vocha"],
    ruijieName: "Ruijie",
    ruijieKind: "WiFi ya makampuni",
    ruijieBody:
      "Boresha mtandao wako wa Ruijie kwa lango la kuingia, takwimu za kina, na usimamizi wa watumiaji wa kiwango cha makampuni.",
    ruijiePoints: ["Muunganisho wa wingu", "Lango la kuingia", "Takwimu za makampuni"],
  },
  auth: {
    registerTitle: "Fungua biashara yako ya hotspot",
    registerSubtitle: "Usajili unafungua akaunti ya mmiliki na majaribio ya siku 7.",
    registerFooter: "Tayari umesajiliwa?",
    loginTitle: "Karibu tena",
    loginSubtitle: "Mmiliki anaona kila site. Mhudumu anaona site aliyopangiwa tu.",
    loginFooter: "Shirika jipya?",
    organization: "Shirika",
    name: "Jina lako",
    email: "Barua pepe",
    password: "Nenosiri",
    wait: "Tafadhali subiri…",
    startTrialButton: "Anza majaribio ya siku 7",
  },
  overview: {
    title: "Muhtasari",
    owner: (name: string) => `${name} kwa muhtasari.`,
    cashier: "Site uliyopangiwa kwa muhtasari.",
    sites: "Site",
    clients: "Wateja waliopo",
    alerts: "Arifa zilizo wazi",
  },
  health: {
    label: "Afya ya AI",
    open: "Fungua maarifa",
    openCount: (count: number) => `${count} wazi`,
  },
  billing: {
    title: "Usajili",
    body: "Bei ya mwezi · site zinazojumuishwa kwa kila mpango",
    expired: "Akaunti hii inahitaji mpango kabla muda wa kulipia haujaendelea.",
    activeUntil: (plan: string, when: string) => `${plan} hadi ${when}.`,
    active: (plan: string) => `${plan}.`,
    trialEnds: (left: string, when: string) => `${left}. Majaribio yanaisha ${when}.`,
    sites: (count: number) => `site ${count}`,
    payTitle: "Lipa kwa pesa ya simu",
    payBody:
      "Chagua mpango hapo juu, kisha weka namba ya 07 au 06. Malipo yaliyothibitishwa yanaongeza siku 30. Muda uliobaki kwenye usajili wa sasa unaendelea.",
    phone: "Namba ya simu ya Tanzania",
    pay: "Lipa sasa",
    sending: "Inatuma ombi…",
    popular: "Maarufu",
  },
  plans: {
    NGORONGORO: {
      summary: "site 1",
      features: ["Site moja ya hotspot", "Vocha za pesa taslimu na lango", "Script ya MikroTik"],
    },
    SERENGETI: {
      summary: "site 3",
      features: ["Hadi site 3", "Dashibodi ya takwimu", "Uchapishaji wa vocha kwa wingi"],
    },
    MIKUMI: {
      summary: "site 7",
      features: ["Hadi site 7", "Takwimu za site nyingi", "Kukatwa kwa RADIUS PoD"],
    },
    KILIMANJARO: {
      summary: "site 15",
      features: ["Hadi site 15", "Vitu vyote vya Serengeti na Mikumi", "Ufuatiliaji wa mafanikio"],
    },
  },
  portal: {
    buy: "Nunua Bando",
    voucher: "Tumia Vocha",
    noPackages: "Hakuna vifurushi kwenye site hii bado.",
    phone: "Namba ya simu",
    pay: "Lipia kwa simu",
    waitingPay: "Inasubiri malipo…",
    voucherCode: "Namba ya vocha",
    enter: "Ingia",
    checking: "Inathibitisha…",
    connectWifi: "Ingia kwenye Wi-Fi",
    payStarted: "Thibitisha malipo kwenye simu yako. Utaingia kiotomatiki.",
    connecting: "Malipo yamekamilika. Tunakuunganisha kwenye Wi-Fi…",
    connectingVoucher: "Vocha imekubaliwa. Tunakuunganisha kwenye Wi-Fi…",
    payDoneNoLink: (code: string) =>
      `Malipo yamekamilika. Namba yako ni ${code}. Bonyeza Ingia kwenye Wi-Fi kama kivinjari hakijaendelea.`,
    payFailed: "Malipo hayajakamilika.",
    payTimeout: "Muda wa malipo umeisha. Kama umelipa, jaribu tena.",
    voucherRejected: "Vocha haikubaliwa.",
    voucherNoLink: (code: string) =>
      `Vocha ${code} imethibitishwa. Bonyeza Ingia kwenye Wi-Fi kama kivinjari hakijaendelea.`,
  },
  ai: {
    nearCapacity: (site: string) => `${site} inakaribia kujaa`,
    needsAttention: (device: string) => `${device} inahitaji uangalizi`,
    capacity: (site: string, percent: number, limit: number, active: number, hardware: string) =>
      `${site} imefika ${percent}% ya wateja ${limit} (${active} wako hewani). Ongeza ${hardware.replace(/^a /, "")} ili kila mteja aendelee kupata kasi sawa.`,
    issue: (device: string, mac: string, ip: string, site: string, detail: string) =>
      `Kifaa ${device} (${mac}, ${ip}) kwenye ${site} kina tatizo la muunganisho: ${detail}. Angalia signal au mpeleke mteja karibu na kifaa cha mtandao.`,
    latency: (ms: number) => `ucheleweshaji wa ms ${ms}`,
    drops: (count: number) => `kukatika kwa muunganisho mara ${count}`,
    and: "na",
    empty: "Ongeza site ili BandoSpot ifuatilie uwezo na afya ya wateja.",
    healthy: (count: number) =>
      count === 1
        ? "Site iko chini ya 80% ya uwezo, bila ucheleweshaji mkubwa wala kukatika kurudia. Wateja wanafurahia intaneti laini."
        : `Site zote ${count} ziko chini ya 80% ya uwezo, bila ucheleweshaji mkubwa wala kukatika kurudia. Wateja wanafurahia intaneti laini.`,
    issues: (count: number) => (count === 1 ? "Kuna jambo 1 linalohitaji hatua." : `Kuna mambo ${count} yanayohitaji hatua.`),
    smooth: "Muunganisho wa wateja unaonekana laini.",
    attention: (count: number) =>
      count === 1 ? "Muunganisho 1 unahitaji uangalizi." : `Miunganisho ${count} inahitaji uangalizi.`,
    capacityWarning: "Onyo la uwezo",
    clientIssue: "Tatizo la mteja",
    ofLimit: (percent: number) => `${percent}% ya kikomo kinachopendekezwa.`,
    active: (active: number, limit: number) => `${active} / ${limit} waliopo`,
    noSitesOwner: "Unda site ili ukaguzi wa uwezo na wateja uanze.",
    noSitesCashier: "Mhudumu huyu hajapangiwa site.",
    noAlerts: "Hakuna onyo la uwezo wala la mteja. Wateja wanafurahia intaneti laini.",
    alerts: "Arifa",
    run: "Fanya uchunguzi wa moja kwa moja",
    markRead: "Weka kuwa imesomwa",
    saving: "Inahifadhi…",
    checking: "Inakagua…",
    read: "Imesomwa",
  },
  profile: {
    title: "Wasifu",
    body: "Taarifa zako za kuingia kwenye shirika hili.",
    organization: "Shirika",
    role: "Wajibu",
    email: "Barua pepe",
    name: "Jina",
    passwordTitle: "Badili nenosiri",
    passwordBody: "Weka nenosiri unalotumia sasa, kisha chagua jipya lenye herufi 8 au zaidi.",
    current: "Nenosiri la sasa",
    next: "Nenosiri jipya",
    save: "Hifadhi nenosiri",
    saved: "Nenosiri limebadilishwa.",
    wrong: "Nenosiri la sasa si sahihi.",
    cashierTitle: "Akaunti yako inasimamiwa na mmiliki",
    cashierBody:
      "Mhudumu hawezi kubadili jina, barua pepe, wala nenosiri. Mwombe mmiliki wa site asasishe akaunti.",
    resetTitle: "Weka nenosiri jipya",
    resetBody: "Mmiliki pekee ndiye anayeweza kubadili akaunti ya mhudumu.",
    reset: "Sasisha nenosiri",
    resetSaved: "Nenosiri la mhudumu limebadilishwa.",
  },
};

export type Messages = typeof en;

export function messages(locale: Locale): Messages {
  return locale === "sw" ? sw : en;
}

const portalErrorEn: Record<string, string> = {
  "Router haijatuma anwani ya kifaa.": "The router did not send the device address.",
  "Weka namba ya vocha yenye herufi 6.": "Enter a 6-character voucher code.",
  "Vocha hii haipatikani kwenye site hii.": "This voucher is not on this site.",
  "Muda wa vocha umeisha.": "This voucher has expired.",
  "Vocha hii imefikia idadi ya vifaa.": "This voucher has reached its device limit.",
  "Weka namba ya Tanzania inayoanza na 07 au 06.": "Enter a Tanzanian number starting with 07 or 06.",
  "Kifurushi hiki hakipo kwenye site hii.": "This package is not on this site.",
  "Malipo ya simu yanaanza TZS 500.": "Mobile payments start at TZS 500.",
  "Malipo hayajaanza. Jaribu tena.": "Payment did not start. Try again.",
  "Ombi si sahihi.": "The request is not valid.",
  "Malipo hayapatikani.": "Payment was not found.",
};

export function translatePortalError(locale: Locale, error: string) {
  if (locale === "sw") return error;
  return portalErrorEn[error] ?? error;
}
