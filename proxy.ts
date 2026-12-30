import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth";

const protectedPrefixes = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/employee", roles: ["EMPLOYEE", "ADMIN"] },
  { prefix: "/student", roles: ["STUDENT"] },
] as const;

export async function proxy(request: NextRequest) {
  const match = protectedPrefixes.find(({ prefix }) =>
    request.nextUrl.pathname.startsWith(prefix),
  );

  if (!match) return NextResponse.next();

  const session = await auth.api.getSession({
    headers: request.headers,
  });

  if (!session?.user) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect", request.nextUrl.pathname);
    return NextResponse.redirect(signInUrl);
  }

  const role = session.user.role as "ADMIN" | "EMPLOYEE" | "STUDENT";
  if (!match.roles.some((allowedRole) => allowedRole === role)) {
    return NextResponse.redirect(new URL("/unauthorized", request.url));
  }

  if (session.user.mustChangePassword && request.nextUrl.pathname !== "/change-password") {
    return NextResponse.redirect(new URL("/change-password", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/employee/:path*", "/student/:path*"],
};
