export const PACKAGE_PRESETS = [
  {
    id: "masaa-6",
    name: "Masaa 6",
    priceTzs: 700,
    durationMins: 6 * 60,
    uploadSpeed: "2M",
    downloadSpeed: "5M",
    maxDevices: 1,
  },
  {
    id: "masaa-24",
    name: "Masaa 24",
    priceTzs: 1_000,
    durationMins: 24 * 60,
    uploadSpeed: "2M",
    downloadSpeed: "5M",
    maxDevices: 1,
  },
  {
    id: "wiki-1",
    name: "Wiki 1",
    priceTzs: 7_000,
    durationMins: 7 * 24 * 60,
    uploadSpeed: "3M",
    downloadSpeed: "10M",
    maxDevices: 2,
  },
  {
    id: "mwezi-1",
    name: "Mwezi 1",
    priceTzs: 25_000,
    durationMins: 30 * 24 * 60,
    uploadSpeed: "5M",
    downloadSpeed: "15M",
    maxDevices: 2,
  },
] as const;

export function formatTzs(amount: number) {
  return `${new Intl.NumberFormat("en-US").format(amount)} TZS`;
}

export function formatDuration(minutes: number, locale: "en" | "sw" = "en") {
  if (minutes % (60 * 24) === 0) {
    const days = minutes / (60 * 24);
    if (locale === "sw") return `siku ${days}`;
    return `${days} ${days === 1 ? "day" : "days"}`;
  }
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    if (locale === "sw") return `masaa ${hours}`;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }
  if (locale === "sw") return `dakika ${minutes}`;
  return `${minutes} min`;
}

export function formatWhen(date: Date, locale: "en" | "sw" = "en") {
  return new Intl.DateTimeFormat(locale === "sw" ? "sw-TZ" : "en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Dar_es_Salaam",
  }).format(date);
}
