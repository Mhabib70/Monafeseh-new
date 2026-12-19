import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/get-current-user";
import { db } from "@/lib/db";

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
        verificationStatus: fullUser.verificationStatus ?? "none",
        qariRank: fullUser.qariRank ?? null,
        creditBalance: fullUser.creditBalance,
        stats: {
          noorPoints: fullUser.noorPoints,
          sessionsAttended: fullUser.sessionsAttended,
          profileCompletion: fullUser.profileCompletion,
          streak: fullUser.streak,
          lastVisit: fullUser.lastVisit.getTime(),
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

export async function PUT(request: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return NextResponse.json(
        { ok: false, error: "ابتدا وارد شوید" },
        { status: 401 },
      );
    }

    const body = await request.json();
    const data: any = {};
    const stringFields = [
      "fullName",
      "gender",
      "province",
      "city",
      "phone",
      "telegramId",
      "education",
      "bio",
      "referredBy",
      "recitationType",
      "reciterNationality",
      "favoriteReciter",
    ] as const;

    for (const field of stringFields) {
      if (body[field] !== undefined) {
        data[field] = typeof body[field] === "string" ? body[field].trim() || null : body[field];
      }
    }

    if (data.fullName === null || data.fullName === "") {
      return NextResponse.json(
        { ok: false, error: "نام کامل الزامی است" },
        { status: 400 },
      );
    }
    if (data.phone && !/^09\d{9}$/.test(data.phone)) {
      return NextResponse.json(
        { ok: false, error: "شماره تماس معتبر نیست" },
        { status: 400 },
      );
    }
    if (body.age !== undefined) {
      const age = Number(body.age);
      if (!Number.isInteger(age) || age < 8 || age > 99) {
        return NextResponse.json(
          { ok: false, error: "سن معتبر نیست" },
          { status: 400 },
        );
      }
      data.age = age;
    }
    if (body.avatarUrl !== undefined) data.avatarUrl = body.avatarUrl || null;
    for (const field of ["recitationSkills", "interests"] as const) {
      if (body[field] !== undefined) {
        if (!Array.isArray(body[field])) {
          return NextResponse.json(
            { ok: false, error: "فرمت مهارت‌ها یا علاقمندی‌ها معتبر نیست" },
            { status: 400 },
          );
        }
        data[field] = JSON.stringify(body[field]);
      }
    }

    const listLength = (value: unknown, fallback: string | null) => {
      if (Array.isArray(value)) return value.length;
      const raw = typeof value === "string" ? value : fallback;
      if (!raw) return 0;
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.length : 0;
      } catch {
        return 0;
      }
    };

    const completionFields = [
      { value: data.fullName ?? currentUser.fullName, weight: 10 },
      { value: data.age ?? currentUser.age, weight: 5 },
      { value: data.gender ?? currentUser.gender, weight: 5 },
      { value: data.province ?? currentUser.province, weight: 5 },
      { value: data.city ?? currentUser.city, weight: 5 },
      { value: currentUser.email, weight: 8 },
      { value: data.phone ?? currentUser.phone, weight: 10 },
      { value: data.avatarUrl ?? currentUser.avatarUrl, weight: 12 },
      { value: data.recitationType ?? currentUser.recitationType, weight: 7 },
      { value: data.reciterNationality ?? currentUser.reciterNationality, weight: 5 },
      { value: data.favoriteReciter ?? currentUser.favoriteReciter, weight: 5 },
      { value: listLength(data.recitationSkills, currentUser.recitationSkills), weight: 8 },
      { value: listLength(data.interests, currentUser.interests), weight: 5 },
      { value: data.bio ?? currentUser.bio, weight: 3 },
      { value: data.education ?? currentUser.education, weight: 3 },
      { value: data.telegramId ?? currentUser.telegramId, weight: 2 },
      { value: data.referredBy ?? currentUser.referredBy, weight: 2 },
    ];
    data.profileCompletion = Math.min(
      100,
      completionFields.reduce(
        (total, field) =>
          total +
          (field.value !== null && field.value !== undefined && field.value !== "" && field.value !== 0
            ? field.weight
            : 0),
        0,
      ),
    );

    const updated = await db.user.update({
      where: { id: currentUser.id },
      data,
      include: { badges: { include: { badge: true } } },
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: updated.id,
        fullName: updated.fullName,
        email: updated.email,
        role: updated.role,
        age: updated.age,
        gender: updated.gender,
        province: updated.province,
        city: updated.city,
        phone: updated.phone,
        telegramId: updated.telegramId,
        avatarUrl: updated.avatarUrl,
        avatarColor: updated.avatarColor,
        bio: updated.bio,
        education: updated.education,
        referredBy: updated.referredBy,
        recitationType: updated.recitationType,
        reciterNationality: updated.reciterNationality,
        favoriteReciter: updated.favoriteReciter,
        recitationSkills: updated.recitationSkills ? JSON.parse(updated.recitationSkills) : [],
        interests: updated.interests ? JSON.parse(updated.interests) : [],
        verificationStatus: updated.verificationStatus ?? "none",
        qariRank: updated.qariRank ?? null,
        creditBalance: updated.creditBalance,
        stats: {
          noorPoints: updated.noorPoints,
          sessionsAttended: updated.sessionsAttended,
          profileCompletion: updated.profileCompletion,
          streak: updated.streak,
          lastVisit: updated.lastVisit.getTime(),
          badges: updated.badges.map((ub) => ({
            id: ub.badge.id,
            title: ub.badge.title,
            description: ub.badge.description,
            icon: ub.badge.icon,
            color: ub.badge.color,
            earnedAt: ub.earnedAt.getTime(),
          })),
        },
        joinedAt: updated.createdAt.getTime(),
      },
    });
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      { ok: false, error: "خطا در به‌روزرسانی پروفایل" },
      { status: 500 },
    );
  }
}
