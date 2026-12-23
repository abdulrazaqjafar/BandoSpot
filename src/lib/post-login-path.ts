import "server-only";

import { isPlatformAdminUser } from "@/lib/platform-admin-server";

/** Where to send the user after a successful login or OTP verify. */
export async function resolvePostLoginPath(
  email: string,
  next: string | null | undefined,
): Promise<string> {
  const platformAdmin = await isPlatformAdminUser(email);
  const safeNext =
    typeof next === "string" && next.startsWith("/dashboard") && !next.startsWith("//")
      ? next
      : null;

  if (platformAdmin) {
    if (safeNext && safeNext.startsWith("/dashboard/admin")) return safeNext;
    if (safeNext && safeNext !== "/dashboard") return safeNext;
    return "/dashboard/admin";
  }

  return safeNext ?? "/dashboard";
}