"use server";

import { compare, hash } from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { trialEndsAtFrom } from "@/lib/access";
import { clearSession, createSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getLocale } from "@/lib/locale";
import { ui } from "@/lib/ui-copy";
import { fieldErrors, loginSchema, registerSchema } from "@/lib/validators";

export type AuthState = {
  message?: string;
  errors?: Record<string, string[] | undefined>;
};

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000;
const attemptStore = new Map<string, { count: number; resetAt: number }>();

// Dummy bcrypt hash to prevent user enumeration via response timing attacks
const DUMMY_HASH = "$2b$12$CwTycUXWue0Thq9StjUM0uJ8d7E2u8Y6V9n9p1Q7G5fR6K8eW1L2m";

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

  // Always run bcrypt compare to neutralize timing attacks
  const targetHash = user ? user.passwordHash : DUMMY_HASH;
  const passwordValid = await compare(parsed.data.password, targetHash);

  if (!user || !passwordValid) {
    recordFailedAttempt(rateKey);
    return { message: ui(locale).actions.emailPassword };
  }

  clearAttempts(rateKey);
  await createSession(user.id);

  const next = formData.get("next");
  const destination =
    typeof next === "string" && next.startsWith("/dashboard") ? next : "/dashboard";
  redirect(destination);
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
