import { randomBytes } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  AUTH_COOKIE,
  SESSION_MAX_AGE,
  sessionCookieOptions,
} from "@/lib/session-token";

export function normalizeIdentifier(raw: string): string {
  return raw
    .trim()
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
}

export async function createAuthSession(userId: string): Promise<string> {
  const sessionToken = randomBytes(32).toString("base64url");
  await db.session.create({
    data: {
      sessionToken,
      userId,
      expires: new Date(Date.now() + SESSION_MAX_AGE * 1000),
    },
  });
  return sessionToken;
}

export function setAuthSessionCookie(
  response: NextResponse,
  request: NextRequest,
  token: string,
): void {
  response.cookies.set(AUTH_COOKIE, token, sessionCookieOptions(request));
}

export function clearAuthSessionCookie(
  response: NextResponse,
  request: NextRequest,
): void {
  response.cookies.set(AUTH_COOKIE, "", {
    ...sessionCookieOptions(request),
    maxAge: 0,
  });
}
