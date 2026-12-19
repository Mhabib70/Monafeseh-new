import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { AUTH_COOKIE, AUTH_HEADER } from "@/lib/session-token";

export async function getCurrentUser() {
  try {
    const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
    const token =
      cookieStore.get(AUTH_COOKIE)?.value ?? headerStore.get(AUTH_HEADER)?.trim();

    if (!token) return null;

    const session = await db.session.findUnique({
      where: { sessionToken: token },
      include: { user: true },
    });

    if (!session || session.expires < new Date()) return null;

    return session.user;
  } catch {
    return null;
  }
}

export async function requireAuth() {
  return getCurrentUser();
}

export async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return null;
  }
  return user;
}
