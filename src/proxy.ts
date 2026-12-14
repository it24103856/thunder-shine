import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });

    if (!token) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const role = token.role as string;

    if (pathname.startsWith("/dashboard/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/login?error=Unauthorized", req.url));
    }

    if (pathname.startsWith("/dashboard/cashier") && !["ADMIN", "CASHIER"].includes(role)) {
      return NextResponse.redirect(new URL("/login?error=Unauthorized", req.url));
    }

    if (pathname.startsWith("/dashboard/floor") && !["ADMIN", "FLOOR"].includes(role)) {
      return NextResponse.redirect(new URL("/login?error=Unauthorized", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};