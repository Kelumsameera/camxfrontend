import { NextResponse, type NextRequest } from "next/server";

// The browser only ever talks to this site; /api is passed on to the API server from here.
// That keeps the session cookie first-party, HttpOnly and out of reach of any other origin.
const backend = (process.env.API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE || "http://localhost:5000").trim().replace(/\/+$/, "").replace(/\/api$/, "");

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  // Never pass on values a visitor could have invented.
  for (const name of ["x-storefront-key", "x-client-ip", "authorization"]) headers.delete(name);
  const key = process.env.STOREFRONT_KEY;
  if (key) {
    const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim();
    headers.set("x-storefront-key", key);
    headers.set("x-client-ip", ip || "");
  }
  return NextResponse.rewrite(new URL(`${request.nextUrl.pathname}${request.nextUrl.search}`, backend), { request: { headers } });
}

export const config = { matcher: "/api/:path*" };
