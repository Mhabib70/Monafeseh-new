import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";

const profileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  age: z.number().int().min(8).max(99).nullable().optional(),
  gender: z.enum(["male", "female"]).nullable().optional(),
  province: z.string().max(100).nullable().optional(),
  city: z.string().max(100).nullable().optional(),
  phone: z.string().regex(/^\+?\d{8,15}$/).optional(),
  telegramId: z.string().max(100).nullable().optional(),
  education: z.string().max(100).nullable().optional(),
  bio: z.string().max(280).nullable().optional(),
  referredBy: z.string().max(100).nullable().optional(),
  recitationType: z.enum(["تحقیق", "ترتیل"]).nullable().optional(),
  reciterNationality: z.enum(["iranian", "foreign"]).nullable().optional(),
  favoriteReciter: z.string().max(100).nullable().optional(),
  recitationSkills: z.array(z.string().max(100)).max(20).optional(),
  interests: z.array(z.string().max(100)).max(20).optional(),
  avatarUrl: z.string().max(500).nullable().optional(),
});

function completionFor(user: any): number {
  const fields = [
    [user.fullName, 10], [user.age, 5], [user.province, 5], [user.city, 5],
    [user.email, 8], [user.phone, 10], [user.avatarUrl, 12], [user.gender, 5],
    [user.recitationType, 7], [user.reciterNationality, 5], [user.favoriteReciter, 5],
    [user.recitationSkills?.length ?? 0, 8], [user.interests?.length ?? 0, 5],
    [user.bio, 3], [user.education, 3], [user.telegramId, 2], [user.referredBy, 2],
  ] as const;
  return Math.min(100, fields.reduce((total, [value, weight]) =>
    total + (value !== null && value !== undefined && value !== "" && value !== 0 ? weight : 0), 0));
}

export async function PUT(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "ابتدا وارد شوید" }, { status: 401 });
  }
  const parsed = profileSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "اطلاعات پروفایل نامعتبر است" }, { status: 400 });
  }
  const current = await db.user.findUnique({ where: { id: user.id } });
  if (!current) {
    return NextResponse.json({ ok: false, error: "کاربر پیدا نشد" }, { status: 404 });
  }
  const values = parsed.data;
  const data: Prisma.UserUpdateInput = {
    ...values,
    recitationSkills: values.recitationSkills ? JSON.stringify(values.recitationSkills) : undefined,
    interests: values.interests ? JSON.stringify(values.interests) : undefined,
  };
  const merged = {
    ...current,
    ...values,
    recitationSkills: values.recitationSkills ?? (current.recitationSkills ? JSON.parse(current.recitationSkills) : []),
    interests: values.interests ?? (current.interests ? JSON.parse(current.interests) : []),
  };
  data.profileCompletion = completionFor(merged);
  await db.user.update({ where: { id: user.id }, data });
  return GET();
}

// GET /api/users/profile
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { ok: false, error: "ابتدا وارد شوید" },
        { status: 401 },
      );
    }

    const fullUser = await db.user.findUnique({
      where: { id: user.id },
      include: { badges: { include: { badge: true } } },
    });

    if (!fullUser) {
      return NextResponse.json(
        { ok: false, error: "کاربر پیدا نشد" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      ok: true,
      user: {
        id: fullUser.id,
        fullName: fullUser.fullName,
        email: fullUser.email,
        role: fullUser.role,
        age: fullUser.age,
        gender: fullUser.gender,
        province: fullUser.province,
        city: fullUser.city,
        phone: fullUser.phone,
        telegramId: fullUser.telegramId,
        avatarUrl: fullUser.avatarUrl,
        avatarColor: fullUser.avatarColor,
        bio: fullUser.bio,
        education: fullUser.education,
        referredBy: fullUser.referredBy,
        recitationType: fullUser.recitationType,
        reciterNationality: fullUser.reciterNationality,
        favoriteReciter: fullUser.favoriteReciter,
        recitationSkills: fullUser.recitationSkills ? JSON.parse(fullUser.recitationSkills) : [],
        interests: fullUser.interests ? JSON.parse(fullUser.interests) : [],
        stats: {
          noorPoints: fullUser.noorPoints,
          sessionsAttended: fullUser.sessionsAttended,
          profileCompletion: fullUser.profileCompletion,
          streak: fullUser.streak,
          badges: fullUser.badges.map((ub) => ({
            id: ub.badge.id,
            title: ub.badge.title,
            description: ub.badge.description,
            icon: ub.badge.icon,
            color: ub.badge.color,
            earnedAt: ub.earnedAt.getTime(),
          })),
        },
        joinedAt: fullUser.createdAt.getTime(),
      },
    });
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json(
      { ok: false, error: "خطا در دریافت پروفایل" },
      { status: 500 },
    );
  }
}
