export type DeviceFingerprint = {
  deviceModel: string;
  osName: string;
};

const ANDROID_BRANDS: { pattern: RegExp; model: string }[] = [
  { pattern: /tecno/i, model: "Tecno" },
  { pattern: /infinix/i, model: "Infinix" },
  { pattern: /itel/i, model: "Itel" },
  { pattern: /samsung|galaxy|\bSM-[A-Z]\d/i, model: "Samsung Galaxy" },
  { pattern: /huawei|\bhonor\b/i, model: "Huawei" },
  { pattern: /redmi|xiaomi|\bpoco\b/i, model: "Xiaomi" },
  { pattern: /\boppo\b/i, model: "Oppo" },
  { pattern: /\bvivo\b/i, model: "Vivo" },
  { pattern: /nokia/i, model: "Nokia" },
  { pattern: /realme/i, model: "Realme" },
];

export function fingerprintUserAgent(userAgent: string | null | undefined): DeviceFingerprint {
  const ua = userAgent?.trim() ?? "";
  if (!ua) return { deviceModel: "Unknown device", osName: "Unknown" };

  if (/smart-?tv|smarttv|\btizen\b|web0s|webos|hbbtv|bravia|netcast|apple\s?tv|\bcrkey\b/i.test(ua)) {
    return { deviceModel: "Smart TV", osName: /android/i.test(ua) ? "Android" : "Linux" };
  }

  if (/iphone|ipod/i.test(ua)) return { deviceModel: "iPhone", osName: "iOS" };
  if (/ipad/i.test(ua)) return { deviceModel: "iPad", osName: "iOS" };

  if (/android/i.test(ua)) {
    const brand = ANDROID_BRANDS.find((item) => item.pattern.test(ua));
    return { deviceModel: brand?.model ?? "Android phone", osName: "Android" };
  }

  if (/windows nt/i.test(ua)) return { deviceModel: "Windows PC", osName: "Windows" };
  if (/mac os x|macintosh/i.test(ua)) return { deviceModel: "Mac", osName: "macOS" };
  if (/\bcros\b/i.test(ua)) return { deviceModel: "Chromebook", osName: "Linux" };
  if (/linux/i.test(ua)) return { deviceModel: "Linux PC", osName: "Linux" };

  return { deviceModel: "Unknown device", osName: "Unknown" };
}
