import { NextResponse, type NextRequest } from "next/server";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import { readSession, SESSION_COOKIE } from "@/lib/session";

function defaultDashboardForSession(session: { email?: string } | null) {
  return session?.email && isPlatformAdminEmail(session.email)
    ? "/dashboard/admin"
    : "/dashboard";
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  const isDashboard = pathname.startsWith("/dashboard");
  const isAdminPortal = pathname === "/admin";
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const platformAdmin = session?.email ? isPlatformAdminEmail(session.email) : false;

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