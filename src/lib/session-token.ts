import type { NextRequest } from "next/server";

export const AUTH_COOKIE = "monafaseh-token";
export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

export function sessionCookieOptions(request: NextRequest) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const proto = forwardedProto
    ? forwardedProto.split(",")[0].trim()
    : request.nextUrl.protocol.replace(":", "");
  const isHttps = proto === "https";

  return {
    httpOnly: true,
    secure: isHttps,
    sameSite: (isHttps ? "none" : "lax") as "none" | "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}
