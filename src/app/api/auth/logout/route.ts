import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { clearAuthSessionCookie } from "@/lib/auth-session";
import { AUTH_COOKIE } from "@/lib/session-token";

export async function POST(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  try {
    if (token) {
      await db.session.deleteMany({ where: { sessionToken: token } });
    }
  } catch {
  }
  const response = NextResponse.json({ ok: true });
  clearAuthSessionCookie(response, request);
  return response;
}
