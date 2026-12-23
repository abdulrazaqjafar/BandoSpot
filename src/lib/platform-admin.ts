/** Platform super-admin gate — must match ADMIN_EMAIL in server .env (not DB). */
export function isPlatformAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  return Boolean(adminEmail && email.trim().toLowerCase() === adminEmail);
}