import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    const isSecure = req.nextUrl.protocol === "https:";

    let token = await getToken({
      req,
      secret,
      secureCookie: isSecure,
      salt: isSecure ? "__Secure-authjs.session-token" : "authjs.session-token",
    });

    if (!token) {
      token = await getToken({ req, secret });
    }

    if (!token) {
      const loginUrl = new URL("/login", req.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (pathname.startsWith("/dashboard/admin") && token.role !== "ADMIN") {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};