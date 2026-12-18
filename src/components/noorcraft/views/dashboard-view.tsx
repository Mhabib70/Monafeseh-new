"use client";

import { useEffect, useState } from "react";
import { useNoorStore } from "@/store/noor-store";
import type { Session } from "@/lib/noorcraft/types";
import { NoorAvatar } from "../noor-avatar";

export function DashboardView() {
  const user = useNoorStore((s) => s.user);
  const setView = useNoorStore((s) => s.setView);
  const setActiveSession = useNoorStore((s) => s.setActiveSession);

  const [sessions, setSessions] = useState<Session[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/sessions", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.ok && Array.isArray(d.sessions)) {
          setSessions(d.sessions);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingSessions(false));
  }, []);

  const handleJoinSession = async (session: Session) => {
    try {
      const res = await fetch(`/api/sessions/${session.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await res.json();
      setActiveSession({
        ...session,
        jitsiRoom: data.jitsiRoom || session.jitsiRoom,
      });
      setView("session-room");
    } catch {
      setActiveSession(session);
      setView("session-room");
    }
  };

  // Default featured session fallback if none in database
  const activeList: Session[] = sessions.length > 0 ? sessions : [
    {
      id: "session-yusuf",
      title: "محفل سوره یوسف",
      host: "محمد طاهری",
      recitationType: "ترتیل",
      reciterNationality: "iranian",
      favoriteReciter: "شهریار پرهیزکار",
      surah: "یوسف",
      capacity: 20,
      participants: 14,
      status: "live",
      jitsiRoom: "monafaseh-yusuf",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
    {
      id: "session-fajr",
      title: "تلاوت مجلسی فجر",
      host: "امیرحسین نوری",
      recitationType: "تحقیق",
      reciterNationality: "iranian",
      favoriteReciter: "عبدالباسط",
      surah: "فجر",
      capacity: 15,
      participants: 9,
      status: "live",
      jitsiRoom: "monafaseh-fajr",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
    {
      id: "session-juz30",
      title: "حلقه جزء سی‌ام",
      host: "رضا مرادی",
      recitationType: "ترتیل",
      reciterNationality: "iranian",
      favoriteReciter: "منشاوی",
      surah: "نبأ",
      capacity: 10,
      participants: 8,
      status: "live",
      jitsiRoom: "monafaseh-juz30",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
    {
      id: "session-rahman",
      title: "محفل انس با سوره رحمن",
      host: "استاد کریمی",
      recitationType: "تحقیق",
      reciterNationality: "iranian",
      favoriteReciter: "مصطفی اسماعیل",
      surah: "الرحمن",
      capacity: 25,
      participants: 18,
      status: "live",
      jitsiRoom: "monafaseh-rahman",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
  ];

  const featuredSession = activeList[0];

  const userStats = {
    weeklyVerses: 124,
    targetVerses: 150,
    noorPoints: user?.stats.noorPoints ?? 480,
    streak: user?.stats.streak ?? 21,
    tajweedScore: 94,
    currentSurah: user?.recitationType === "تحقیق" ? "اسراء (آیه ۱۰۶)" : "الرحمن (آیه ۱۳)",
    maqam: "بیات",
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Greeting & Filter Row */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-2xl lg:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
            سلام، {user?.fullName || "قاری گرامی"}
          </h1>
          <p className="text-sm lg:text-base text-light-on-surface-variant dark:text-dark-on-surface-variant">
            امروز با آرامش کلام وحی تلاوت کن
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 dark:border-dark-outline-variant/40 px-3.5 py-1.5 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              calendar_today
            </span>
            <span>۲۱ تا ۲۷ آذر</span>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 dark:border-dark-outline-variant/40 px-3.5 py-1.5 text-xs font-semibold text-light-on-surface dark:text-dark-on-surface shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              schedule
            </span>
            <span>جزء ۲۴</span>
          </div>

          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-light-on-surface dark:bg-dark-primary text-light-surface-container-lowest dark:text-dark-on-primary pr-3.5 pl-1 py-1 text-xs font-bold hover:bg-light-primary dark:hover:bg-emerald-400 transition-colors shadow-xs"
          >
            <span>گزارش هفتگی</span>
            <span className="w-6 h-6 rounded-full bg-light-surface-container-lowest dark:bg-dark-on-primary text-light-on-surface dark:text-dark-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[14px]">arrow_back</span>
            </span>
          </button>
        </div>
      </section>

      {/* 3-Column Spatial Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch flex-1">
        {/* Right Column (lg:col-span-4 in RTL): Reciter Activity, 2x2 Bento Metrics & Daily Plan */}
        <section aria-label="فعالیت قاری" className="lg:col-span-4 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-base lg:text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              فعالیت تلاوت شما
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950/80 text-light-primary dark:text-dark-primary text-xs font-bold">
              سطح فعال
            </span>
          </div>

          {/* Reciter Summary Card */}
          <div className="rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-4 flex items-center gap-4 shadow-xs">
            <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 ring-2 ring-turquoise-soft dark:ring-emerald-800">
              <NoorAvatar
                name={user?.fullName || "قاری"}
                color={user?.avatarColor || "#146C3B"}
                avatarUrl={user?.avatarUrl}
                gender={user?.gender}
                size="lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 flex-1 min-w-0">
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  نام قاری
                </span>
                <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface truncate block">
                  {user?.fullName || "مهمان"}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  سوره جاری
                </span>
                <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface truncate block">
                  {userStats.currentSurah}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  مقام صوتی
                </span>
                <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface">
                  {userStats.maqam}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  امتیاز نور
                </span>
                <span className="font-bold text-xs text-light-primary dark:text-dark-primary tabular-nums">
                  {userStats.noorPoints} نور
                </span>
              </div>
            </div>
          </div>

          {/* 2x2 Metric Bento Cards */}
          <div className="grid grid-cols-2 gap-3.5">
            {/* Metric 1: Dot Matrix (آیات تلاوت‌شده) */}
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-3.5 flex flex-col justify-between gap-3 shadow-xs">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-full bg-turquoise-soft dark:bg-emerald-950/80 text-turquoise-glow flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">menu_book</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    آیات هفته
                  </span>
                  <span className="text-base font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {userStats.weeklyVerses}/{userStats.targetVerses}
                  </span>
                </div>
              </div>
              {/* Dot Matrix Visual */}
              <div className="grid grid-cols-7 gap-1 pt-1" aria-hidden="true">
                {Array.from({ length: 14 }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-2 h-2 rounded-full ${
                      i < 10
                        ? "bg-turquoise-glow"
                        : i < 12
                        ? "bg-light-primary dark:bg-dark-primary"
                        : "bg-light-outline-variant/50 dark:bg-dark-outline-variant/50"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Metric 2: Radial Gauge (امتیاز نور) */}
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-3.5 flex flex-col justify-between gap-2 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-light-secondary-container/30 dark:bg-dark-secondary-container/30 text-accent flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                      star
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      امتیاز نور
                    </span>
                    <span className="text-base font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {userStats.noorPoints}
                    </span>
                  </div>
                </div>
              </div>
              {/* Radial Progress indicator */}
              <div className="flex items-center gap-2 pt-1">
                <div className="relative w-8 h-8 flex items-center justify-center">
                  <svg viewBox="0 0 36 36" className="w-8 h-8 -rotate-90">
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      className="text-light-outline-variant/30 dark:text-dark-outline-variant/30"
                    />
                    <path
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.5"
                      strokeDasharray="72, 100"
                      className="text-accent"
                    />
                  </svg>
                  <span className="absolute text-[9px] font-bold text-accent">۷۲٪</span>
                </div>
                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                  سطح ۳ قاری · ۱۲۰ تا سطح بعد
                </span>
              </div>
            </div>

            {/* Metric 3: Target Streak (هدف روزانه) */}
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-3.5 flex flex-col justify-between gap-2 shadow-xs">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-full bg-light-error-container/30 dark:bg-red-950/50 text-light-error dark:text-dark-error flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">local_fire_department</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    زنجیره تلاوت
                  </span>
                  <span className="text-base font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {userStats.streak} روز
                  </span>
                </div>
              </div>
              <div className="flex items-end gap-1 h-6 pt-1">
                <span className="flex-1 h-2 rounded-full bg-turquoise-soft dark:bg-emerald-950" />
                <span className="flex-1 h-3 rounded-full bg-turquoise-soft dark:bg-emerald-950" />
                <span className="flex-1 h-4 rounded-full bg-turquoise-glow/60" />
                <span className="flex-1 h-5 rounded-full bg-turquoise-glow" />
                <span className="flex-1 h-6 rounded-full bg-light-primary dark:bg-dark-primary" />
              </div>
            </div>

            {/* Metric 4: Tajweed Precision (دقت تجوید) */}
            <div className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-3.5 flex flex-col justify-between gap-2 shadow-xs">
              <div className="flex items-start justify-between gap-1">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-turquoise-soft dark:bg-emerald-950/80 text-turquoise-glow flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[18px]">graphic_eq</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      دقت تجوید
                    </span>
                    <span className="text-base font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      {userStats.tajweedScore}٪
                    </span>
                  </div>
                </div>
                <span className="px-1.5 py-0.5 rounded-full bg-turquoise-soft text-light-primary text-[10px] font-bold">
                  +۴٪
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
                <span>مخارج ۹۶٪</span>
                <span>غنه ۹۲٪</span>
              </div>
            </div>
          </div>

          {/* Daily Recitation Plan Card */}
          <div className="mt-auto rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-4 flex flex-col gap-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface">
                برنامه تلاوت امروز
              </span>
              <span className="text-xs font-bold text-light-primary dark:text-dark-primary tabular-nums">
                ۲ از ۳ بخش
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-xs text-light-on-surface dark:text-dark-on-surface">
                <span>سوره اسراء · آیات ۹۰ تا ۱۱۱</span>
                <span className="font-bold text-light-primary dark:text-dark-primary tabular-nums">۷۵٪</span>
              </div>
              <div className="w-full h-2 rounded-full bg-turquoise-soft dark:bg-dark-surface-container-high overflow-hidden">
                <div className="w-3/4 h-full rounded-full bg-turquoise-glow" />
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              <span>مرور جزء سی‌ام (تلاوت صبح)</span>
              <span className="inline-flex items-center gap-1 text-light-primary dark:text-dark-primary font-bold">
                <span className="material-symbols-outlined text-[14px]">check_circle</span>
                تکمیل شد
              </span>
            </div>
          </div>
        </section>

        {/* Center Column: Featured Verse Banner + Spatial Reciter Showcase + 4 Shortcut Tiles */}
        <section aria-label="نمای محفل زنده" className="lg:col-span-4 flex flex-col items-center justify-between gap-4">
          {/* Featured Verse Card (Top Center) */}
          <div className="w-full rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/25 dark:border-dark-outline-variant/40 p-4 text-center flex flex-col items-center gap-1.5 shadow-xs">
            <span className="px-3 py-1 rounded-full bg-turquoise-soft dark:bg-emerald-950/70 text-light-primary dark:text-dark-primary text-xs font-bold">
              آیه برگزیده محفل · اسراء ۱۰۶
            </span>
            <p className="font-quran text-lg lg:text-xl text-light-primary dark:text-dark-primary font-bold leading-relaxed pt-1">
              وَقُرْآنًا فَرَقْنَاهُ لِتَقْرَأَهُ عَلَى النَّاسِ عَلَىٰ مُكْثٍ
            </p>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              «و قرآنی که بخش‌بندی کردیم تا آن را با آرامش بر مردم بخوانی»
            </p>
          </div>

          {/* Large Reciter Live Session Showcase */}
          <div className="relative w-full flex-1 min-h-[280px] rounded-2xl overflow-hidden border border-turquoise-glow/25 dark:border-dark-outline-variant/40 flex items-center justify-center bg-gradient-to-b from-light-primary-container/20 to-light-surface-container-lowest dark:from-dark-surface-container-high dark:to-dark-surface shadow-xs">
            <div className="pointer-events-none absolute inset-4 rounded-2xl bg-turquoise-glow/15 blur-2xl" aria-hidden="true" />
            
            {/* Visual Cover / Decorative Islamic Pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(#146C3B_1px,transparent_1px)] [background-size:16px_16px] opacity-25" />
            
            <div className="relative z-10 flex flex-col items-center text-center p-6 gap-3">
              <div className="w-20 h-20 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center ring-4 ring-turquoise-soft shadow-lg animate-pulse">
                <span className="material-symbols-outlined text-[36px]">podcasts</span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="inline-flex items-center gap-1 self-center px-2.5 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950 text-light-primary dark:text-dark-primary text-xs font-bold">
                  <span className="w-2 h-2 rounded-full bg-turquoise-glow animate-ping" />
                  هم‌اکنون تلاوت زنده
                </span>
                <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                  {featuredSession.title}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  میزبان: {featuredSession.host} · سوره {featuredSession.surah}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleJoinSession(featuredSession)}
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:scale-105 transition-transform shadow-md"
              >
                <span>ورود به محفل زنده</span>
                <span className="material-symbols-outlined text-[16px]">north_west</span>
              </button>
            </div>

            {/* Floating Top Left Callout */}
            <div className="absolute top-3 left-3 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/30 px-3 py-1 flex items-center gap-1.5 shadow-xs">
              <span className="w-2 h-2 rounded-full bg-turquoise-glow" />
              <span className="text-[11px] font-bold text-light-primary dark:text-dark-primary tabular-nums">
                {featuredSession.participants} قاری حاضر
              </span>
            </div>
          </div>

          {/* 4 Shortcut Action Tiles */}
          <div className="w-full grid grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => setView("create-session")}
              className="rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/25 dark:border-dark-outline-variant/40 p-2.5 flex flex-col items-center text-center gap-1.5 hover:border-light-primary transition-colors shadow-xs"
            >
              <span className="w-9 h-9 rounded-full bg-turquoise-soft dark:bg-emerald-950/80 text-light-primary dark:text-dark-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">add_circle</span>
              </span>
              <span className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface">
                تشکیل محفل
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView("challenge")}
              className="rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/25 dark:border-dark-outline-variant/40 p-2.5 flex flex-col items-center text-center gap-1.5 hover:border-light-primary transition-colors shadow-xs"
            >
              <span className="w-9 h-9 rounded-full bg-light-secondary-container/30 dark:bg-dark-secondary-container/30 text-accent flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">emoji_events</span>
              </span>
              <span className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface">
                چالش رقابت
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView("lounge")}
              className="rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/25 dark:border-dark-outline-variant/40 p-2.5 flex flex-col items-center text-center gap-1.5 hover:border-light-primary transition-colors shadow-xs"
            >
              <span className="w-9 h-9 rounded-full bg-turquoise-soft dark:bg-emerald-950/80 text-turquoise-glow flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">forum</span>
              </span>
              <span className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface">
                تالار گفتگو
              </span>
            </button>

            <button
              type="button"
              onClick={() => setView("blog")}
              className="rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/25 dark:border-dark-outline-variant/40 p-2.5 flex flex-col items-center text-center gap-1.5 hover:border-light-primary transition-colors shadow-xs"
            >
              <span className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">article</span>
              </span>
              <span className="text-[11px] font-bold text-light-on-surface dark:text-dark-on-surface">
                بلاگ و مقالات
              </span>
            </button>
          </div>
        </section>

        {/* Left Column (lg:col-span-4 in RTL): Host Card, Live Sessions List & Hot Challenge CTA */}
        <section aria-label="محافل زنده و رقابت" className="lg:col-span-4 flex flex-col gap-4">
          {/* Host / Active Session Card */}
          <div className="rounded-2xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-4 flex items-center gap-3.5 shadow-xs">
            <div className="w-12 h-12 rounded-xl bg-light-primary/10 dark:bg-emerald-950 flex items-center justify-center shrink-0 ring-2 ring-turquoise-soft">
              <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary">
                school
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 flex-1 min-w-0">
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  محفل شبانه
                </span>
                <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface truncate block">
                  استاد کریمی
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  زمان برگزاری
                </span>
                <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  ۲۱:۰۰ تا ۲۲:۰۰
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  ظرفیت جلسه
                </span>
                <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  ۲۰ قاری
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  محور محفل
                </span>
                <span className="font-bold text-xs text-light-primary dark:text-dark-primary truncate block">
                  ترتیل سوره رحمن
                </span>
              </div>
            </div>
          </div>

          {/* Live Sessions List (4 items) */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                محافل زنده تلاوت
              </h2>
              <button
                type="button"
                onClick={() => setView("sessions")}
                className="text-xs font-bold text-light-primary dark:text-dark-primary hover:underline"
              >
                مشاهده همه
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {activeList.slice(0, 4).map((s) => (
                <div
                  key={s.id}
                  className="rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 pl-1 pr-3 py-1 flex items-center justify-between gap-2 shadow-xs hover:border-light-primary transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-full bg-turquoise-soft dark:bg-emerald-950 flex items-center justify-center shrink-0 text-light-primary dark:text-dark-primary">
                      <span className="material-symbols-outlined text-[16px]">podcasts</span>
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface truncate">
                        {s.title}
                      </p>
                      <p className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        میزبان: {s.host} · سوره {s.surah}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleJoinSession(s)}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-on-surface dark:bg-dark-primary text-light-surface-container-lowest dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary dark:hover:bg-emerald-400 shrink-0 transition-colors"
                  >
                    <span>پیوستن</span>
                    <span className="material-symbols-outlined text-[12px]">north_west</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Hot Challenge Card */}
          <div className="rounded-2xl bg-gradient-to-br from-light-primary to-light-primary-container dark:from-emerald-950 dark:to-emerald-900 text-light-on-primary p-4 flex flex-col gap-3 shadow-md mt-auto">
            <div className="flex items-center justify-between">
              <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs font-bold leading-none">
                چالش داغ امروز
              </span>
              <span className="text-xs font-semibold tabular-nums text-turquoise-soft">
                +۵۰ امتیاز نور
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <h3 className="font-headline text-base font-bold text-white">
                دوئل تلاوت در مقام حجاز
              </h3>
              <p className="text-xs text-white/80">
                رقابت ۳ دقیقه‌ای با قاریان آنلاین · داوری توسط حضار محفل
              </p>
            </div>

            <button
              type="button"
              onClick={() => setView("challenge")}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-xl bg-light-secondary-container text-light-on-secondary-container text-xs font-bold hover:bg-light-secondary-container/90 transition-colors shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">emoji_events</span>
              <span>ورود به میدان چالش</span>
            </button>
          </div>
        </section>
      </div>

      {/* Weekly Report Modal */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl bg-light-surface dark:bg-dark-surface p-6 border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-light-outline-variant/30 pb-3">
              <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                گزارش عملکرد هفتگی تلاوت
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 rounded-2xl bg-turquoise-soft/50 dark:bg-emerald-950/40 border border-turquoise-glow/30">
                <span className="block text-xs text-light-on-surface-variant">مجموع آیات تلاوت‌شده</span>
                <span className="text-xl font-bold text-light-primary dark:text-dark-primary tabular-nums">۱۲۴ آیه</span>
              </div>
              <div className="p-3 rounded-2xl bg-light-secondary-container/30 dark:bg-dark-secondary-container/30 border border-accent/30">
                <span className="block text-xs text-light-on-surface-variant">امتیاز کسب‌شده</span>
                <span className="text-xl font-bold text-accent tabular-nums">+۶۵ نور</span>
              </div>
              <div className="p-3 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="block text-xs text-light-on-surface-variant">دقایق تلاوت زنده</span>
                <span className="text-xl font-bold tabular-nums">۷۸ دقیقه</span>
              </div>
              <div className="p-3 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high">
                <span className="block text-xs text-light-on-surface-variant">تشویق‌های دریافتی</span>
                <span className="text-xl font-bold tabular-nums">۴۸ احسنت</span>
              </div>
            </div>

            <p className="text-xs text-light-on-surface-variant text-center">
              استمرار شما در هفته جاری عالی بوده است! به تلاوت روزانه ادامه دهید تا نشان «تلاوت‌گر برتر» را دریافت کنید.
            </p>

            <button
              type="button"
              onClick={() => setReportModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-light-primary text-light-on-primary text-xs font-bold"
            >
              متشکرم، ادامه تلاوت
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
