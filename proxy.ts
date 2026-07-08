import { NextRequest, NextResponse } from "next/server";

// Optional shared-password gate. Only active if APP_PASSWORD is set, so a
// public-but-paid Apify-backed API route isn't left open to anyone who finds
// the Vercel URL. Leave APP_PASSWORD unset for local development.
export function proxy(req: NextRequest) {
  const password = process.env.APP_PASSWORD;
  if (!password) return NextResponse.next();

  const cookie = req.cookies.get("app_auth")?.value;
  if (cookie === password) return NextResponse.next();

  if (req.nextUrl.pathname.startsWith("/login") || req.nextUrl.pathname.startsWith("/api/login")) {
    return NextResponse.next();
  }

  if (req.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = req.nextUrl.clone();
  loginUrl.pathname = "/login";
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
