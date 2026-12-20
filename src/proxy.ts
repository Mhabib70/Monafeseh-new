import { NextRequest, NextResponse } from "next/server";
import { consumeRateLimit, isCrossSiteRequest } from "./lib/request-security";

const WINDOW_MS = 15 * 60 * 1000;
const GENERAL_LIMIT = 1200;
const STRICT_LIMIT = 60;
const strictPrefixes = [
  "/api/auth/",
  "/api/payment/",
  "/api/admin/",
  "/api/verify/",
  "/api/eitaa/",
  "/api/upload-avatar",
  "/api/blog/upload",
  "/api/profile/gallery",
];

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("cf-connecting-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

export function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (
    isCrossSiteRequest({
      method: request.method,
      path,
      requestOrigin: request.nextUrl.origin,
      origin: request.headers.get("origin"),
      fetchSite: request.headers.get("sec-fetch-site"),
    })
  ) {
    return NextResponse.json(
      { ok: false, error: "درخواست cross-site مجاز نیست" },
      { status: 403 },
    );
  }

  const strict = strictPrefixes.some((prefix) => path.startsWith(prefix));
  const result = consumeRateLimit(
    `${clientIp(request)}:${path}`,
    strict ? STRICT_LIMIT : GENERAL_LIMIT,
    WINDOW_MS,
  );
  const headers = {
    "RateLimit-Limit": String(result.limit),
    "RateLimit-Remaining": String(result.remaining),
    "RateLimit-Reset": String(Math.max(0, Math.ceil((result.resetAt - Date.now()) / 1000))),
  };

  if (!result.allowed) {
    return NextResponse.json(
      { ok: false, error: "تعداد درخواست‌ها بیش از حد مجاز است" },
      {
        status: 429,
        headers: { ...headers, "Retry-After": String(result.retryAfter) },
      },
    );
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = { matcher: "/api/:path*" };
