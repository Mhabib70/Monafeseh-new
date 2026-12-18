import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";
import { CREDIT_VALUE_TOMAN, PLATFORM_FEE_PERCENT } from "@/lib/payment/saman";
import { priceCapForRank } from "@/lib/noorcraft/constants";

const ONLINE_WINDOW_MS = 5 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "ورود لازم است" }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const masterId = String(body?.masterId ?? "");
    if (!masterId) {
      return NextResponse.json({ ok: false, error: "masterId الزامی است" }, { status: 400 });
    }
    if (masterId === user.id) {
      return NextResponse.json({ ok: false, error: "نمی‌توانید جلسه با خودتان رزرو کنید" }, { status: 400 });
    }

    const master = await db.user.findUnique({ where: { id: masterId } });
    if (!master || master.verificationStatus !== "approved" || !master.isOfferingPrivateSessions) {
      return NextResponse.json({ ok: false, error: "این قاری برای جلسه خصوصی در دسترس نیست" }, { status: 400 });
    }
    if (Date.now() - master.lastVisit.getTime() > ONLINE_WINDOW_MS) {
      return NextResponse.json({ ok: false, error: "این قاری آنلاین نیست" }, { status: 400 });
    }

    const bookingCredits = Math.min(
      priceCapForRank(master.qariRank),
      Math.max(1, master.privateSessionPrice ?? 1),
    );
    const booking = await db.$transaction(async (tx) => {
      const claimed = await tx.user.updateMany({
        where: { id: user.id, creditBalance: { gte: bookingCredits } },
        data: { creditBalance: { decrement: bookingCredits } },
      });
      if (claimed.count !== 1) throw new Error("INSUFFICIENT_CREDITS");
      const student = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      const session = await tx.recitationSession.create({
        data: {
          title: `جلسه خصوصی با ${master.fullName}`,
          description: `جلسه خصوصی رزرو‌شده توسط ${student.fullName}`,
          hostId: master.id,
          recitationType: master.recitationType ?? "ترتیل",
          reciterNationality: master.reciterNationality ?? "iranian",
          favoriteReciter: master.favoriteReciter ?? "عبدالباسط",
          surah: "—",
          capacity: 2,
          status: "private",
          passwordProtected: true,
          genderRestriction: "all",
          jitsiRoom: `monafaseh-private-${randomUUID()}`,
        },
      });
      await tx.sessionParticipant.createMany({
        data: [
          { sessionId: session.id, userId: master.id },
          { sessionId: session.id, userId: student.id },
        ],
      });

      const creditsValue = bookingCredits * CREDIT_VALUE_TOMAN;
      const platformFee = Math.round((creditsValue * PLATFORM_FEE_PERCENT) / 100);
      const booking = await tx.masterBooking.create({
        data: {
          masterId: master.id,
          studentId: student.id,
          sessionId: session.id,
          creditsSpent: bookingCredits,
          creditsValue,
          platformFee,
          masterEarning: creditsValue - platformFee,
          status: "active",
        },
        include: { session: true },
      });
      await tx.creditTransaction.create({
        data: {
          userId: student.id,
          type: "spend",
          amount: bookingCredits,
          balanceAfter: student.creditBalance,
          description: `رزرو جلسه خصوصی با ${master.fullName}`,
          bookingId: booking.id,
        },
      });
      return booking;
    });

    return NextResponse.json({
      ok: true,
      booking: {
        id: booking.id,
        sessionId: booking.sessionId,
        sessionTitle: booking.session?.title,
        jitsiRoom: booking.session?.jitsiRoom,
      },
    });
  } catch (error) {
    if ((error as Error).message === "INSUFFICIENT_CREDITS") {
      return NextResponse.json(
        { ok: false, error: "امتیاز کافی برای رزرو این جلسه ندارید" },
        { status: 400 },
      );
    }
    console.error("Master booking error:", error);
    return NextResponse.json({ ok: false, error: "خطا در رزرو جلسه" }, { status: 500 });
  }
}
