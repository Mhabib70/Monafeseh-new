import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";

const ONE_HOUR_MS = 60 * 60 * 1000;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "ابتدا وارد شوید" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const providedPassword = String(body?.password ?? "");
    const session = await db.recitationSession.findUnique({
      where: { id },
      include: { participants: true },
    });
    if (!session) {
      return NextResponse.json({ ok: false, error: "محفل پیدا نشد" }, { status: 404 });
    }
    if (session.status === "ended" || session.startedAt.getTime() < Date.now() - ONE_HOUR_MS) {
      await db.recitationSession.update({
        where: { id },
        data: { status: "ended", endedAt: new Date() },
      });
      return NextResponse.json({ ok: false, error: "این محفل پایان یافته است" }, { status: 403 });
    }

    const existing = session.participants.find((participant) => participant.userId === user.id);
    if (!existing) {
      if (session.genderRestriction !== "all" && session.genderRestriction !== user.gender) {
        return NextResponse.json(
          { ok: false, error: "این محفل با جنسیت حساب شما سازگار نیست" },
          { status: 403 },
        );
      }
      if (session.passwordProtected) {
        if (!session.password || !providedPassword) {
          return NextResponse.json({ ok: false, error: "رمز محفل اشتباه است" }, { status: 403 });
        }
        const isHash = session.password.startsWith("$2");
        const valid = isHash
          ? await bcrypt.compare(providedPassword, session.password)
          : providedPassword === session.password;
        if (!valid) {
          return NextResponse.json({ ok: false, error: "رمز محفل اشتباه است" }, { status: 403 });
        }
        if (!isHash) {
          await db.recitationSession.update({
            where: { id },
            data: { password: await bcrypt.hash(providedPassword, 10) },
          });
        }
      }
    }

    const result = await db.$transaction(async (tx) => {
      const fresh = await tx.recitationSession.findUnique({
        where: { id },
        include: { participants: true },
      });
      if (!fresh || fresh.status === "ended") {
        return { ok: false as const, error: "این محفل پایان یافته است", status: 403 };
      }
      const member = fresh.participants.find((participant) => participant.userId === user.id);
      if (member) return { ok: true as const, alreadyJoined: true, session: fresh };
      if (fresh.participants.length >= fresh.capacity) {
        return { ok: false as const, error: "ظرفیت محفل تکمیل است", status: 403 };
      }
      await tx.sessionParticipant.create({
        data: { sessionId: fresh.id, userId: user.id },
      });
      return { ok: true as const, alreadyJoined: false, session: fresh };
    });

    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      ok: true,
      alreadyJoined: result.alreadyJoined,
      jitsiRoom: result.session.jitsiRoom,
      genderRestriction: result.session.genderRestriction,
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const fresh = await db.recitationSession.findUnique({
        where: { id },
        select: { jitsiRoom: true, genderRestriction: true },
      });
      return NextResponse.json({
        ok: true,
        alreadyJoined: true,
        jitsiRoom: fresh?.jitsiRoom,
        genderRestriction: fresh?.genderRestriction,
      });
    }
    console.error("Join session error:", error);
    return NextResponse.json({ ok: false, error: "خطا در پیوستن به محفل" }, { status: 500 });
  }
}
