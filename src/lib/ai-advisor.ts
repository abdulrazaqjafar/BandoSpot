import type { Locale } from "@/lib/i18n";
import { messages } from "@/lib/i18n";

export const CAPACITY_RATIO = 0.8;
export const LATENCY_LIMIT_MS = 150;
export const DROP_LIMIT = 3;
export const ACTIVE_WINDOW_MS = 5 * 60 * 1000;
export const ISSUE_WINDOW_MS = 30 * 60 * 1000;

export type SessionSignal = {
  macAddress: string;
  ipAddress: string;
  deviceModel: string;
  latencyMs: number | null;
  dropCount: number;
  isOnline: boolean;
  lastSeenAt: Date;
};

export type SiteSignal = {
  id: string;
  name: string;
  routerModel: string;
  maxRecommendedUsers: number;
  sessions: SessionSignal[];
};

export type CapacityWarning = {
  kind: "CAPACITY_WARNING";
  siteId: string;
  siteName: string;
  title: string;
  message: string;
  basis: string;
  activeUsers: number;
  limit: number;
  percent: number;
  hardware: string;
};

export type ClientIssue = {
  kind: "CLIENT_ISSUE";
  siteId: string;
  siteName: string;
  title: string;
  message: string;
  basis: string;
  deviceModel: string;
  macAddress: string;
  ipAddress: string;
  latencyMs: number | null;
  dropCount: number;
};

export type AdvisorAlert = CapacityWarning | ClientIssue;

export type SiteGauge = {
  siteId: string;
  siteName: string;
  routerModel: string;
  activeUsers: number;
  limit: number;
  percent: number;
  pressured: boolean;
  issueCount: number;
};

export type HealthReport = {
  healthy: boolean;
  summary: string;
  gauges: SiteGauge[];
  alerts: AdvisorAlert[];
};

export function alertFingerprint(alert: Pick<AdvisorAlert, "kind" | "siteId"> & { macAddress?: string }) {
  if (alert.kind === "CLIENT_ISSUE" && alert.macAddress) {
    return `CLIENT_ISSUE:${alert.siteId}:${alert.macAddress}`;
  }
  return `CAPACITY_WARNING:${alert.siteId}`;
}

export function recommendHardware(routerModel: string, maxRecommendedUsers: number) {
  const model = routerModel.toLowerCase();
  if (maxRecommendedUsers >= 150 || /4011|5009|\bccr\b/.test(model)) {
    return "a dual-band access point";
  }
  if (maxRecommendedUsers >= 40 || /ac2|ax2|ax3|hap ax/.test(model)) {
    return "a MikroTik RB4011";
  }
  return "a MikroTik hAP ac2";
}

function hardwarePhrase(hardware: string, locale: Locale) {
  if (locale === "en") return hardware;
  if (hardware === "a dual-band access point") return "kituo cha mtandao cha bendi mbili";
  if (hardware === "a MikroTik RB4011") return "MikroTik RB4011";
  return "MikroTik hAP ac2";
}

function capacityMessage(
  site: SiteSignal,
  activeUsers: number,
  percent: number,
  hardware: string,
  locale: Locale,
) {
  return messages(locale).ai.capacity(
    site.name,
    percent,
    site.maxRecommendedUsers,
    activeUsers,
    hardwarePhrase(hardware, locale),
  );
}

function issueMessage(siteName: string, session: SessionSignal, locale: Locale) {
  const copy = messages(locale).ai;
  const pains: string[] = [];
  if ((session.latencyMs ?? 0) > LATENCY_LIMIT_MS) pains.push(copy.latency(session.latencyMs ?? 0));
  if (session.dropCount >= DROP_LIMIT) pains.push(copy.drops(session.dropCount));
  return copy.issue(session.deviceModel, session.macAddress, session.ipAddress, siteName, pains.join(` ${copy.and} `));
}

export function analyzeSites(sites: SiteSignal[], now = new Date(), locale: Locale = "en"): HealthReport {
  const gauges: SiteGauge[] = [];
  const alerts: AdvisorAlert[] = [];

  for (const site of sites) {
    const limit = Math.max(1, site.maxRecommendedUsers);
    const activeUsers = site.sessions.filter(
      (session) =>
        session.isOnline && now.getTime() - session.lastSeenAt.getTime() <= ACTIVE_WINDOW_MS,
    ).length;
    const percent = Math.round((activeUsers / limit) * 100);
    const pressured = activeUsers / limit >= CAPACITY_RATIO;
    const recent = site.sessions.filter(
      (session) => now.getTime() - session.lastSeenAt.getTime() <= ISSUE_WINDOW_MS,
    );
    const troubled = recent.filter(
      (session) => (session.latencyMs ?? 0) > LATENCY_LIMIT_MS || session.dropCount >= DROP_LIMIT,
    );

    gauges.push({
      siteId: site.id,
      siteName: site.name,
      routerModel: site.routerModel,
      activeUsers,
      limit,
      percent,
      pressured,
      issueCount: troubled.length,
    });

    if (pressured) {
      const hardware = recommendHardware(site.routerModel, site.maxRecommendedUsers);
      alerts.push({
        kind: "CAPACITY_WARNING",
        siteId: site.id,
        siteName: site.name,
        title: messages(locale).ai.nearCapacity(site.name),
        message: capacityMessage(site, activeUsers, percent, hardware, locale),
        basis: `${locale}:${percent}:${activeUsers}:${limit}:${hardware}`,
        activeUsers,
        limit,
        percent,
        hardware,
      });
    }

    for (const session of troubled) {
      alerts.push({
        kind: "CLIENT_ISSUE",
        siteId: site.id,
        siteName: site.name,
        title: messages(locale).ai.needsAttention(session.deviceModel),
        message: issueMessage(site.name, session, locale),
        basis: `${locale}:${session.latencyMs ?? 0}:${session.dropCount}`,
        deviceModel: session.deviceModel,
        macAddress: session.macAddress,
        ipAddress: session.ipAddress,
        latencyMs: session.latencyMs,
        dropCount: session.dropCount,
      });
    }
  }

  const copy = messages(locale).ai;
  const healthy = alerts.length === 0;
  const summary = healthy
    ? sites.length === 0
      ? copy.empty
      : copy.healthy(sites.length)
    : copy.issues(alerts.length);

  return { healthy, summary, gauges, alerts };
}

type Narrative = { summary?: string; alerts?: { fingerprint?: string; message?: string }[] };

function stripFence(text: string) {
  return text.replace(/```json/gi, "").replace(/```/g, "").trim();
}

async function askGemini(prompt: string, apiKey: string) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
      }),
      signal: AbortSignal.timeout(8000),
    },
  );
  if (!response.ok) throw new Error("Gemini request failed");
  const body = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  if (!text.trim()) throw new Error("Gemini returned an empty reply");
  return text;
}

async function askOpenAI(prompt: string, apiKey: string) {
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.4,
      max_tokens: 700,
      messages: [
        {
          role: "system",
          content:
            "You write short hotspot advice for Tanzanian site owners. Keep every number, site name, MAC, IP, and hardware model unchanged.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("OpenAI request failed");
  const body = (await response.json()) as { choices?: { message?: { content?: string } }[] };
  const text = body.choices?.[0]?.message?.content ?? "";
  if (!text.trim()) throw new Error("OpenAI returned an empty reply");
  return text;
}

export async function narrateReport(report: HealthReport, locale: Locale = "en"): Promise<HealthReport> {
  const gemini = process.env.GEMINI_API_KEY?.trim();
  const openai = process.env.OPENAI_API_KEY?.trim();
  if ((!gemini && !openai) || report.alerts.length === 0) return report;

  const prompt = [
    "Rewrite this hotspot health report for a Tanzanian site owner.",
    locale === "sw"
      ? "Write only in Swahili. Do not include English sentences."
      : "Write only in English. Do not include Swahili sentences.",
    "Do not change site names, percentages, client counts, hardware models, device names, MAC addresses, IP addresses, or latency numbers.",
    "Return only JSON: {\"summary\": string, \"alerts\": [{\"fingerprint\": string, \"message\": string}]}",
    JSON.stringify({
      summary: report.summary,
      alerts: report.alerts.map((alert) => ({
        fingerprint: alertFingerprint(alert),
        message: alert.message,
      })),
    }),
  ].join("\n");

  try {
    const raw = gemini ? await askGemini(prompt, gemini) : await askOpenAI(prompt, openai!);
    const parsed = JSON.parse(stripFence(raw)) as Narrative;
    const byId = new Map(
      (parsed.alerts ?? [])
        .filter((item) => item.fingerprint && item.message)
        .map((item) => [item.fingerprint as string, item.message as string]),
    );
    return {
      ...report,
      summary: parsed.summary?.trim() || report.summary,
      alerts: report.alerts.map((alert) => ({
        ...alert,
        message: byId.get(alertFingerprint(alert))?.trim() || alert.message,
      })),
    };
  } catch {
    return report;
  }
}
