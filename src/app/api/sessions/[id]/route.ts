import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";
import { formatSession } from "@/lib/session-format";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "ابتدا وارد شوید" },
        { status: 401 },
      );
    }

    const { id } = await params;
    const session = await db.recitationSession.findUnique({
      where: { id },
      include: {
        host: {
          select: {
            fullName: true,
            avatarColor: true,
            avatarUrl: true,
            gender: true,
            province: true,
            city: true,
          },
        },
        participants: true,
      },
    });

    if (!session || session.status === "ended") {
      return NextResponse.json(
        { ok: false, error: "محفل پیدا نشد" },
        { status: 404 },
      );
    }

    return NextResponse.json({ ok: true, session: formatSession(session) });
  } catch (error) {
    console.error("Session detail fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "خطا در دریافت محفل" },
      { status: 500 },
    );
  }
}
