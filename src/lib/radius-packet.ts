import { timingSafeEqual } from "node:crypto";

export function secretMatches(expected: string, provided: string) {
  const left = Buffer.from(expected);
  const right = Buffer.from(provided);
  if (left.length !== right.length) {
    timingSafeEqual(left, Buffer.alloc(left.length, 1));
    return false;
  }
  return timingSafeEqual(left, right);
}

function flatten(value: unknown): string | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed || null;
  }
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) return value.length > 0 ? flatten(value[0]) : null;
  if (value && typeof value === "object" && "value" in value) {
    return flatten((value as { value: unknown }).value);
  }
  return null;
}

function readKey(body: unknown, name: string) {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  const key = Object.keys(record).find((item) => item.toLowerCase() === name.toLowerCase());
  if (!key) return null;
  return flatten(record[key]);
}

export function radiusAttribute(body: unknown, name: string) {
  const direct = readKey(body, name);
  if (direct) return direct;
  if (body && typeof body === "object" && "request" in body) {
    return readKey((body as { request: unknown }).request, name);
  }
  return null;
}

export function radiusCredentials(request: Request, body: unknown) {
  const authorization = request.headers.get("authorization") ?? "";
  if (authorization.toLowerCase().startsWith("basic ")) {
    const decoded = Buffer.from(authorization.slice(6).trim(), "base64").toString("utf8");
    const split = decoded.indexOf(":");
    if (split > 0) {
      return { nasIdentifier: decoded.slice(0, split), secret: decoded.slice(split + 1) };
    }
  }

  const secret = authorization.toLowerCase().startsWith("bearer ")
    ? authorization.slice(7).trim()
    : request.headers.get("x-radius-secret")?.trim() ?? "";
  const nasIdentifier =
    request.headers.get("x-nas-identifier")?.trim() || radiusAttribute(body, "NAS-Identifier") || "";
  if (!secret || !nasIdentifier) return null;
  return { nasIdentifier, secret };
}

export function rateLimit(uploadSpeed: string, downloadSpeed: string) {
  const upload = uploadSpeed.trim();
  const download = downloadSpeed.trim();
  if (!upload || !download) return null;
  return `${upload}/${download}`;
}

export function acceptReply(timeoutSeconds: number, limit: string) {
  return {
    control: { "Auth-Type": { type: "string", value: ["Accept"] } },
    reply: {
      "Session-Timeout": { type: "integer", value: [timeoutSeconds] },
      "Mikrotik-Rate-Limit": { type: "string", value: [limit] },
    },
    "Session-Timeout": timeoutSeconds,
    "Mikrotik-Rate-Limit": limit,
  };
}

export function rejectReply(message: string) {
  return {
    control: { "Auth-Type": { type: "string", value: ["Reject"] } },
    reply: { "Reply-Message": { type: "string", value: [message] } },
    "Reply-Message": message,
  };
}

export function readLatencyMs(body: unknown) {
  const raw = radiusAttribute(body, "latencyMs") ?? radiusAttribute(body, "Latency-Ms");
  if (!raw) return null;
  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value < 0 || value > 60_000) return null;
  return value;
}

export function accountingKind(body: unknown) {
  const raw = (radiusAttribute(body, "Acct-Status-Type") ?? "").toLowerCase().replaceAll("_", "-");
  if (raw === "start") return "start" as const;
  if (raw === "stop") return "stop" as const;
  if (raw === "interim-update" || raw === "interim" || raw === "alive") return "interim" as const;
  return null;
}
