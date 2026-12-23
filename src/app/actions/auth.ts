"use server";

import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { compare, hash } from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { resolvePostLoginPath } from "@/lib/post-login-path";
import { isPlatformAdminUser } from "@/lib/platform-admin-server";
import { Role } from "@prisma/client";
import { trialEndsAtFrom } from "@/lib/access";
import { clearSession, createSession } from "@/lib/auth";
import { sendLoginOtpEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validators";

export type AuthState = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
  otpRequired?: boolean;
  challengeToken?: string;
  maskedEmail?: string;
};

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const OTP_TTL_SECONDS = 5 * 60;
const attemptStore = new Map<string, { count: number; resetAt: number }>();

const DUMMY_HASH = "$2b$12$CwTycUXWue0Thq9StjUM0uJ8d7E2u8Y6V9n9p1Q7G5fR6K8eW1L2m";

function getOtpSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET is not configured.");
  }
  return new TextEncoder().encode(secret);
}

function hashOtpCode(userId: string, code: string): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "";
  return createHmac("sha256", secret)
    .update(`bandospot-otp:${userId}:${code}`)
    .digest("hex");
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  if (local.length <= 2) return `${local[0] || "*"}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

async function getClientKey(identifier: string): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return `${forwarded}:${identifier.toLowerCase()}`;
}

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = attemptStore.get(key);
  if (!entry) return false;
  if (now > entry.resetAt) {
    attemptStore.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attemptStore.get(key);
  if (!entry || now > entry.resetAt) {
    attemptStore.set(key, { count: 1, resetAt: now + LOCKOUT_MS });
  } else {
    entry.count += 1;
  }
}

function clearAttempts(key: string): void {
  attemptStore.delete(key);
}

function isBotSubmission(formData: FormData): boolean {
  const honeypot = formData.get("website");
  if (typeof honeypot === "string" && honeypot.trim().length > 0) {
    return true;
  }
  const renderedAt = Number(formData.get("_ts") || 0);
  if (renderedAt > 0 && Date.now() - renderedAt < 1200) {
    return true;
  }
  return false;
}

function isStrongPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password)
  );
}

export async function register(_state: AuthState, formData: FormData): Promise<AuthState> {
  const locale = await getLocale();
  const isSw = locale === "sw";

  if (isBotSubmission(formData)) {
    return {
      message: isSw
        ? "Ombi limekataliwa kwa sababu za kiusalama. Tafadhali jaribu tena."
        : "Submission blocked by security check. Please try again.",
    };
  }

  const parsed = registerSchema.safeParse({
    organizationName: formData.get("organizationName"),
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  if (!isStrongPassword(parsed.data.password)) {
    return {
      errors: {
        password: [
          isSw
            ? "Nenosiri lazima liwe na angalau herufi 8, herufi kubwa, herufi ndogo, na namba."
            : "Password must be at least 8 characters and include uppercase, lowercase, and a number.",
        ],
      },
    };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const rateKey = await getClientKey(`reg:${email}`);
  if (isRateLimited(rateKey)) {
    return {
      message: isSw
        ? "Majaribio mengi sana. Tafadhali subiri dakika 15 kabla ya kujaribu tena."
        : "Too many attempts. Please wait 15 minutes before trying again.",
    };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    recordFailedAttempt(rateKey);
    return {
      errors: {
        email: [
          isSw
            ? "Akaunti yenye barua pepe hii tayari ipo."
            : "An account with this email already exists.",
        ],
      },
    };
  }

  const passwordHash = await hash(parsed.data.password, 12);
  const now = new Date();

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      passwordHash,
      role: Role.TENANT_OWNER,
      organization: {
        create: {
          name: parsed.data.organizationName.trim(),
          trialEndsAt: trialEndsAtFrom(now),
        },
      },
    },
  });

  clearAttempts(rateKey);
  await createSession(user.id);
  redirect("/dashboard");
}

export async function login(_state: AuthState, formData: FormData): Promise<AuthState> {
  const locale = await getLocale();
  const isSw = locale === "sw";

  if (isBotSubmission(formData)) {
    return {
      message: isSw
        ? "Ombi limekataliwa kwa sababu za kiusalama. Tafadhali jaribu tena."
        : "Submission blocked by security check. Please try again.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { errors: fieldErrors(parsed.error) };
  }

  const email = parsed.data.email.trim().toLowerCase();
  const rateKey = await getClientKey(email);

  if (isRateLimited(rateKey)) {
    return {
      message: isSw
        ? "Umekosea mara nyingi. Akaunti imefungwa kwa dakika 15 kwa usalama wako."
        : "Too many failed login attempts. Please wait 15 minutes and try again.",
    };
  }

  const user = await prisma.user.findUnique({
    where: { email },
  });

  const targetHash = user ? user.passwordHash : DUMMY_HASH;
  const passwordValid = await compare(parsed.data.password, targetHash);

  const adminPortal = formData.get("adminPortal") === "1";

  if (!user || !passwordValid) {
    recordFailedAttempt(rateKey);
    return { message: ui(locale).actions.emailPassword };
  }

  if (adminPortal && !(await isPlatformAdminUser(user.email))) {
    recordFailedAttempt(rateKey);
    return { message: ui(locale).actions.emailPassword };
  }

  clearAttempts(rateKey);

  const otpCode = String(randomInt(100000, 1000000));
  const otpHash = hashOtpCode(user.id, otpCode);
  const nextRaw = formData.get("next");
  const nextHint = adminPortal
    ? "/dashboard/admin"
    : typeof nextRaw === "string" && nextRaw.startsWith("/dashboard")
      ? nextRaw
      : null;
  const destination = await resolvePostLoginPath(user.email, nextHint);

  const sent = await sendLoginOtpEmail({
    to: user.email,
    name: user.name,
    code: otpCode,
    locale,
  });

  if (!sent.ok) {
    return { message: sent.error };
  }

  const challengeToken = await new SignJWT({
    sub: user.id,
    email: user.email,
    otpHash,
    next: destination,
    purpose: "login-2fa",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${OTP_TTL_SECONDS}s`)
    .sign(getOtpSecret());

  return {
    otpRequired: true,
    challengeToken,
    maskedEmail: maskEmail(user.email),
  };
}

export async function verifyLoginOtp(_state: AuthState, formData: FormData): Promise<AuthState> {
  const locale = await getLocale();
  const isSw = locale === "sw";

  const challengeToken = String(formData.get("challengeToken") || "").trim();
  const maskedEmail = String(formData.get("maskedEmail") || "").trim();
  const code = String(formData.get("code") || "")
    .replace(/\s+/g, "")
    .trim();

  if (!challengeToken) {
    return {
      message: isSw
        ? "Muda wa uthibitisho umeisha. Tafadhali ingia tena."
        : "Verification session expired. Please sign in again.",
    };
  }

  if (!/^\d{6}$/.test(code)) {
    return {
      otpRequired: true,
      challengeToken,
      maskedEmail,
      errors: {
        code: [
          isSw
            ? "Ingiza msimbo sahihi wa tarakimu 6."
            : "Enter a valid 6-digit verification code.",
        ],
      },
    };
  }

  let payload: {
    sub?: string;
    email?: string;
    otpHash?: string;
    next?: string;
    purpose?: string;
  };

  try {
    const verified = await jwtVerify(challengeToken, getOtpSecret());
    payload = verified.payload as typeof payload;
  } catch {
    return {
      message: isSw
        ? "Msimbo wa uthibitisho umeisha muda wake. Tafadhali ingia tena."
        : "Your verification code has expired. Please sign in again.",
    };
  }

  if (
    payload.purpose !== "login-2fa" ||
    !payload.sub ||
    !payload.email ||
    !payload.otpHash
  ) {
    return {
      message: isSw
        ? "Ombi la uthibitisho si sahihi. Tafadhali ingia tena."
        : "Invalid verification request. Please sign in again.",
    };
  }

  const otpRateKey = await getClientKey(`otp:${payload.email}`);
  if (isRateLimited(otpRateKey)) {
    return {
      message: isSw
        ? "Umekosea msimbo mara nyingi. Tafadhali subiri dakika 15 kisha ingia tena."
        : "Too many incorrect codes. Please wait 15 minutes and sign in again.",
    };
  }

  const candidateHash = hashOtpCode(payload.sub, code);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(payload.otpHash, "hex");
  const isMatch = a.length === b.length && timingSafeEqual(a, b);

  if (!isMatch) {
    recordFailedAttempt(otpRateKey);
    return {
      otpRequired: true,
      challengeToken,
      maskedEmail,
      errors: {
        code: [
          isSw
            ? "Msimbo ulioingiza si sahihi. Angalia barua pepe yako na ujaribu tena."
            : "Incorrect verification code. Check your email and try again.",
        ],
      },
    };
  }

  clearAttempts(otpRateKey);
  await createSession(payload.sub);

  const dbUser = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { email: true },
  });
  const email = (dbUser?.email ?? payload.email).trim().toLowerCase();
  const destination = await resolvePostLoginPath(
    email,
    typeof payload.next === "string" ? payload.next : null,
  );
  redirect(destination);
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
