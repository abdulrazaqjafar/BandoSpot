import "server-only";

import { SESSION_COOKIE } from "@/lib/session";

/** Shared session cookie options (www + apex must match in production). */
export function sessionCookieDomain(): string | undefined {
  const explicit = process.env.SESSION_COOKIE_DOMAIN?.trim();
  if (explicit) return explicit;
  if (process.env.NODE_ENV !== "production") return undefined;
  const blob = `${process.env.APP_URL ?? ""} ${process.env.NEXT_PUBLIC_APP_URL ?? ""}`;
  if (/bandospot\.net/i.test(blob)) return ".bandospot.net";
  return undefined;
}

export function sessionCookieOptions() {
  const domain = sessionCookieDomain();
  return {
    name: SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(domain ? { domain } : {}),
  };
}