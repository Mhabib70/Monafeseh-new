import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "ورود لازم است" }, { status: 401 });
    }
    const { id } = await params;
    const session = await db.recitationSession.findUnique({
      where: { id },
      select: { id: true, hostId: true, jitsiRoom: true },
    });
    if (!session) {
      return NextResponse.json({ ok: false, error: "محفل پیدا نشد" }, { status: 404 });
    }
    const membership = await db.sessionParticipant.findUnique({
      where: { sessionId_userId: { sessionId: id, userId: user.id } },
      select: { id: true },
    });
    if (!membership && session.hostId !== user.id && user.role !== "admin") {
      return NextResponse.json({ ok: false, error: "دسترسی به این محفل ندارید" }, { status: 403 });
    }

    const participants = await db.sessionParticipant.findMany({
      where: { sessionId: id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            avatarColor: true,
            avatarUrl: true,
            gender: true,
            recitationType: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });
    const formatted = participants.map((participant, index) => ({
      id: participant.user.id,
      name: participant.user.fullName,
      avatarColor: participant.user.avatarColor,
      avatarUrl: participant.user.avatarUrl,
      order: index,
    }));

    return NextResponse.json({ ok: true, participants: formatted, jitsiRoom: session.jitsiRoom });
  } catch (error) {
    console.error("Participants fetch error:", error);
    return NextResponse.json({ ok: false, error: "خطا در دریافت شرکت‌کنندگان" }, { status: 500 });
  }
}
