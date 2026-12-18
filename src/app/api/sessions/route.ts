import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";

const ONE_HOUR_MS = 60 * 60 * 1000;

async function endStaleSessions() {
  const oneHourAgo = new Date(Date.now() - ONE_HOUR_MS);
  const stale = await db.recitationSession.findMany({
    where: { status: { not: "ended" }, startedAt: { lt: oneHourAgo } },
    select: { id: true },
  });
  if (stale.length === 0) return;
  const ids = stale.map((session) => session.id);
  await db.recitationSession.updateMany({
    where: { id: { in: ids } },
    data: { status: "ended", endedAt: new Date() },
  });
  await db.sessionParticipant.deleteMany({ where: { sessionId: { in: ids } } });
}

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    await endStaleSessions();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";
    const recitationType = searchParams.get("recitationType") || "all";
    const where: Prisma.RecitationSessionWhereInput = {
      status: status === "all" ? { not: "ended" } : status,
      OR: [{ status: { in: ["open", "live"] } }],
    };
    if (user) {
      where.OR?.push(
        { hostId: user.id },
        { participants: { some: { userId: user.id } } },
      );
    }
    if (recitationType !== "all") where.recitationType = recitationType;

    const sessions = await db.recitationSession.findMany({
      where,
      include: {
        host: {
          select: {
            id: true,
            fullName: true,
            avatarColor: true,
            avatarUrl: true,
            gender: true,
          },
        },
        participants: { select: { userId: true } },
      },
      orderBy: { startedAt: "desc" },
      take: 100,
    });

    const formatted = sessions.map((session) => ({
      id: session.id,
      title: session.title,
      description: session.description,
      hostId: session.hostId,
      hostName: session.host.fullName,
      hostAvatarColor: session.host.avatarColor,
      hostAvatarUrl: session.host.avatarUrl,
      hostGender: session.host.gender,
      recitationType: session.recitationType,
      reciterNationality: session.reciterNationality,
      favoriteReciter: session.favoriteReciter,
      surah: session.surah,
      capacity: session.capacity,
      attendees: session.participants.length,
      status: session.status,
      passwordProtected: session.passwordProtected,
      genderRestriction: session.genderRestriction,
      startedAt: session.startedAt.getTime(),
    }));

    return NextResponse.json({ ok: true, sessions: formatted });
  } catch (error) {
    console.error("Sessions fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "خطا در دریافت محفل‌ها" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "ابتدا وارد شوید" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const title = String(body?.title ?? "").trim();
    const description = String(body?.description ?? "").trim();
    const recitationType = String(body?.recitationType ?? "");
    const reciterNationality = String(body?.reciterNationality ?? "iranian");
    const favoriteReciter = String(body?.favoriteReciter ?? "آزاد").trim();
    const surah = String(body?.surah ?? "—").trim();
    const isPrivate = body?.isPrivate === true;
    const password = String(body?.password ?? "");
    const capacity = Number(body?.capacity ?? 10);
    const genderRestriction = String(body?.genderRestriction ?? user.gender ?? "");

    if (!title || title.length > 120 || !["تحقیق", "ترتیل"].includes(recitationType)) {
      return NextResponse.json({ ok: false, error: "عنوان و نوع تلاوت نامعتبر است" }, { status: 400 });
    }
    if (!["iranian", "foreign"].includes(reciterNationality)) {
      return NextResponse.json({ ok: false, error: "ملیت قاری نامعتبر است" }, { status: 400 });
    }
    if (!Number.isInteger(capacity) || capacity < 2 || capacity > 100) {
      return NextResponse.json({ ok: false, error: "ظرفیت باید بین ۲ تا ۱۰۰ نفر باشد" }, { status: 400 });
    }
    if (!["male", "female"].includes(genderRestriction)) {
      return NextResponse.json({ ok: false, error: "جنسیت شرکت‌کنندگان را مشخص کنید" }, { status: 400 });
    }
    if (isPrivate && (password.length < 4 || password.length > 128)) {
      return NextResponse.json({ ok: false, error: "رمز محفل خصوصی باید بین ۴ تا ۱۲۸ کاراکتر باشد" }, { status: 400 });
    }

    const passwordHash = isPrivate ? await bcrypt.hash(password, 10) : null;
    const jitsiRoom = `monafaseh-${randomUUID()}`;
    const newSession = await db.$transaction(async (tx) => {
      const session = await tx.recitationSession.create({
        data: {
          title,
          description: description || null,
          hostId: user.id,
          recitationType,
          reciterNationality,
          favoriteReciter,
          surah,
          capacity,
          status: isPrivate ? "private" : "open",
          passwordProtected: isPrivate,
          password: passwordHash,
          genderRestriction,
          jitsiRoom,
        },
      });
      await tx.sessionParticipant.create({
        data: { sessionId: session.id, userId: user.id },
      });
      return session;
    });

    return NextResponse.json({
      ok: true,
      sessionId: newSession.id,
      jitsiRoom,
      genderRestriction,
    });
  } catch (error) {
    console.error("Session create error:", error);
    return NextResponse.json({ ok: false, error: "خطا در ایجاد محفل" }, { status: 500 });
  }
}
