import { NextResponse, type NextRequest } from "next/server";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { readSession, SESSION_COOKIE } from "@/lib/session";

function sessionIsPlatformAdmin(session: { email?: string; platformAdmin?: boolean } | null) {
  if (!session) return false;
  if (session.platformAdmin) return true;
  return session.email ? isPlatformAdminEmail(session.email) : false;
}

function defaultDashboardForSession(session: { email?: string; platformAdmin?: boolean } | null) {
  return sessionIsPlatformAdmin(session) ? "/dashboard/admin" : "/dashboard";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  const isDashboard = pathname.startsWith("/dashboard");
  const isAdminPortal = pathname === "/admin";
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const platformAdmin = sessionIsPlatformAdmin(session);

  if (isDashboard && !session) {
    const login = pathname.startsWith("/dashboard/admin")
      ? new URL("/admin", request.url)
      : new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if (isDashboard && session && platformAdmin && pathname === "/dashboard") {
    return NextResponse.redirect(new URL("/dashboard/admin", request.url));
  }

  if ((isAuthPage || isAdminPortal) && session) {
    return NextResponse.redirect(
      new URL(defaultDashboardForSession(session), request.url),
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register", "/admin"],
};