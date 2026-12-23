import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "bandospot_session";

export type SessionPayload = {
  sub: string;
  email?: string;
  platformAdmin?: boolean;
};

function authSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET is not set.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(userId: string, email?: string, platformAdmin?: boolean) {
  const normalized = email?.trim().toLowerCase();
  const claims: Record<string, string | boolean> = {};
  if (normalized) claims.email = normalized;
  if (platformAdmin) claims.platformAdmin = true;
  return new SignJWT(Object.keys(claims).length ? claims : {})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(authSecret());
}

export async function readSession(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, authSecret());
    if (!payload.sub) return null;
    const email =
      typeof payload.email === "string" && payload.email.includes("@")
        ? payload.email.trim().toLowerCase()
        : undefined;
    const platformAdmin = payload.platformAdmin === true;
    return { sub: payload.sub, email, platformAdmin } satisfies SessionPayload;
  } catch {
    return null;
  }
}
