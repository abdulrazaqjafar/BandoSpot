import "server-only";

import { isPlatformAdminEmail } from "@/lib/platform-admin";

/** Where to send the user after a successful login or OTP verify. */
export function resolvePostLoginPath(email: string, next: string | null | undefined): string {
  const platformAdmin = isPlatformAdminEmail(email);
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