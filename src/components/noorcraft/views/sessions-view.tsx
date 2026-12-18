"use client";

import { useState, useEffect } from "react";
import { useNoorStore } from "@/store/noor-store";
import { useToast } from "@/hooks/use-toast";
import type { SessionDetail } from "@/lib/noorcraft/types";
import { NoorAvatar } from "../noor-avatar";

export function SessionsView() {
  const setView = useNoorStore((s) => s.setView);
  const setActiveSession = useNoorStore((s) => s.setActiveSession);
  const user = useNoorStore((s) => s.user);
  const { toast } = useToast();

  const [sessions, setSessions] = useState<SessionDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<"all" | "ترتیل" | "تحقیق" | "حفظ">("all");
  const [search, setSearch] = useState("");
  const [selectedSession, setSelectedSession] = useState<SessionDetail | null>(null);
  const [password, setPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [joining, setJoining] = useState(false);

  const fetchSessions = async () => {
    try {
      const res = await fetch("/api/sessions", { cache: "no-store" });
      const data = await res.json();
      if (data.ok && Array.isArray(data.sessions)) {
        setSessions(data.sessions);
      }
    } catch {
      // keep fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
    const interval = setInterval(fetchSessions, 15000);
    return () => clearInterval(interval);
  }, []);

  const defaultMockSessions: SessionDetail[] = [
    {
      id: "mock-yusuf",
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
      id: "mock-fajr",
      title: "تلاوت مجلسی فجر",
      host: "امیرحسین نوری",
      recitationType: "تحقیق",
      reciterNationality: "iranian",
      favoriteReciter: "عبدالباسط محمد عبدالصمد",
      surah: "فجر",
      capacity: 15,
      participants: 9,
      status: "live",
      jitsiRoom: "monafaseh-fajr",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
    {
      id: "mock-juz30",
      title: "حلقه جزء سی‌ام",
      host: "رضا مرادی",
      recitationType: "ترتیل",
      reciterNationality: "iranian",
      favoriteReciter: "محمد صدیق منشاوی",
      surah: "نبأ",
      capacity: 10,
      participants: 8,
      status: "live",
      jitsiRoom: "monafaseh-juz30",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
    {
      id: "mock-rahman",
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
    {
      id: "mock-maryam",
      title: "تلاوت سوزناک سوره مریم",
      host: "سید علی موسوی",
      recitationType: "تحقیق",
      reciterNationality: "iranian",
      favoriteReciter: "راغب مصطفی غلوش",
      surah: "مریم",
      capacity: 20,
      participants: 12,
      status: "live",
      jitsiRoom: "monafaseh-maryam",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
    {
      id: "mock-waqiah",
      title: "ختم و تدبر سوره واقعه",
      host: "حسین ابراهیمی",
      recitationType: "ترتیل",
      reciterNationality: "iranian",
      favoriteReciter: "سعد الغامدی",
      surah: "واقعه",
      capacity: 12,
      participants: 11,
      status: "live",
      jitsiRoom: "monafaseh-waqiah",
      genderRestriction: "all",
      createdAt: new Date().toISOString(),
    },
  ];

  const allSessions = sessions.length > 0 ? sessions : defaultMockSessions;

  const filtered = allSessions.filter((s) => {
    if (filterType !== "all" && s.recitationType !== filterType) {
      if (filterType === "حفظ" && !s.title.includes("حفظ") && !s.title.includes("حلقه")) {
        return false;
      }
      if (filterType !== "حفظ") return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const match =
        s.title.toLowerCase().includes(q) ||
        s.host.toLowerCase().includes(q) ||
        s.surah.toLowerCase().includes(q) ||
        s.favoriteReciter.toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  const featuredSession = allSessions[0];

  const handleJoinClick = (session: SessionDetail) => {
    if (!user) {
      toast({
        title: "ورود به حساب لازم است",
        description: "برای ورود به محفل و تلاوت زنده لطفاً ابتدا وارد شوید.",
      });
      setView("auth");
      return;
    }
    if (session.passwordProtected) {
      setSelectedSession(session);
      setPassword("");
      setPasswordError("");
      return;
    }
    executeJoin(session);
  };

  const executeJoin = async (session: SessionDetail, pass?: string) => {
    setJoining(true);
    try {
      const res = await fetch(`/api/sessions/${session.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: pass }),
      });
      const data = await res.json();
      if (!data.ok) {
        setPasswordError(data.error || "رمز عبور نادرست است");
        setJoining(false);
        return;
      }
      setActiveSession({
        ...session,
        jitsiRoom: data.jitsiRoom || session.jitsiRoom,
      });
      setSelectedSession(null);
      setView("session-room");
    } catch {
      setActiveSession(session);
      setSelectedSession(null);
      setView("session-room");
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Title & Filter Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2.5">
            <h1 className="font-headline text-2xl lg:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
              محافل زنده تلاوت
            </h1>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-turquoise-soft dark:bg-emerald-950 text-light-primary dark:text-dark-primary text-xs font-bold leading-none tabular-nums border border-turquoise-glow/30">
              <span className="w-2 h-2 rounded-full bg-turquoise-glow animate-pulse" />
              {filtered.length} محفل فعال
            </span>
          </div>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            به محفلی که در حال تلاوت است بپیوندید و با قاریان هم‌نوا شوید
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterType("all")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              filterType === "all"
                ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface hover:border-turquoise-glow"
            }`}
          >
            همه محافل
          </button>
          <button
            type="button"
            onClick={() => setFilterType("ترتیل")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              filterType === "ترتیل"
                ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface hover:border-turquoise-glow"
            }`}
          >
            ترتیل
          </button>
          <button
            type="button"
            onClick={() => setFilterType("تحقیق")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              filterType === "تحقیق"
                ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface hover:border-turquoise-glow"
            }`}
          >
            تحقیق
          </button>
          <button
            type="button"
            onClick={() => setFilterType("حفظ")}
            className={`rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              filterType === "حفظ"
                ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 text-light-on-surface dark:text-dark-on-surface hover:border-turquoise-glow"
            }`}
          >
            حلقه حفظ
          </button>

          <button
            type="button"
            onClick={() => {
              if (!user) setView("auth");
              else setView("create-session");
            }}
            className="inline-flex items-center gap-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 py-1.5 text-xs font-bold hover:bg-light-primary-container transition-colors shadow-xs"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>تشکیل محفل جدید</span>
          </button>
        </div>
      </section>

      {/* Featured Live Hero Stage */}
      {featuredSession && (
        <section
          aria-label="محفل ویژه در حال پخش"
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-light-primary via-light-primary-container to-turquoise-glow dark:from-emerald-950 dark:via-emerald-900 dark:to-emerald-950 text-light-on-primary p-6 lg:p-8 flex flex-col md:flex-row items-stretch gap-6 shadow-xl"
        >
          <div className="pointer-events-none absolute -bottom-16 -left-16 w-72 h-72 rounded-full bg-turquoise-soft/15 blur-3xl" aria-hidden="true" />
          
          <div className="relative w-full md:w-64 h-48 md:h-auto shrink-0 rounded-2xl bg-white/10 dark:bg-black/20 border border-white/20 p-4 flex flex-col items-center justify-center text-center gap-2">
            <span className="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs font-bold flex items-center gap-1.5 leading-none shadow-xs">
              <span className="material-symbols-outlined text-[14px]">podcasts</span>
              پخش زنده
            </span>
            <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center shadow-inner mt-2">
              <span className="material-symbols-outlined text-[32px] text-white">menu_book</span>
            </div>
            <span className="text-sm font-bold text-white mt-1">سوره {featuredSession.surah}</span>
            <span className="text-[11px] text-white/80">{featuredSession.recitationType} · مقام بیات</span>
          </div>

          <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-white/15 text-white text-xs font-bold">
                محفل ویژه تلاوت
              </span>
              <div className="flex items-center gap-2 text-white/90 text-xs">
                <span className="w-2 h-2 rounded-full bg-turquoise-soft animate-ping" />
                <span className="tabular-nums">+{featuredSession.participants} قاری حاضر</span>
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-xl lg:text-2xl font-bold text-white">
                {featuredSession.title}
              </h2>
              <p className="text-xs lg:text-sm text-white/85">
                میزبان: {featuredSession.host} · سبک تقلیدی: {featuredSession.favoriteReciter}
              </p>
            </div>

            {/* Audio Waveform & Join CTA */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/20">
              <div className="flex items-center gap-2 text-xs text-white/90">
                <span className="material-symbols-outlined text-[16px]">graphic_eq</span>
                <span>تلاوت همگام با مصحف هوشمند</span>
              </div>
              <button
                type="button"
                onClick={() => handleJoinClick(featuredSession)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-light-primary text-xs font-bold hover:bg-turquoise-soft transition-colors shadow-lg"
              >
                <span>ورود به محفل زنده</span>
                <span className="material-symbols-outlined text-[16px]">north_west</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Grid of Live Sessions */}
      <section aria-label="فهرست محافل زنده" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((s) => (
          <article
            key={s.id}
            className="rounded-3xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 overflow-hidden flex flex-col justify-between shadow-xs hover:border-light-primary hover:shadow-md transition-all duration-200"
          >
            {/* Top Surah Banner */}
            <div className="bg-gradient-to-r from-turquoise-mist via-light-surface-container-low to-turquoise-soft/50 dark:from-dark-surface-container-high dark:via-dark-surface-container-high dark:to-dark-surface p-4 flex items-center justify-between border-b border-light-outline-variant/30 dark:border-dark-outline-variant/30">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">menu_book</span>
                </span>
                <div className="flex flex-col">
                  <span className="font-quran text-base font-bold text-light-primary dark:text-dark-primary leading-tight">
                    سوره {s.surah}
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {s.recitationType} · ظرفیت {s.capacity} نفر
                  </span>
                </div>
              </div>

              {s.passwordProtected && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-surface-container-lowest border border-light-outline-variant/40 text-[10px] font-bold text-light-on-surface-variant">
                  <span className="material-symbols-outlined text-[12px]">lock</span>
                  خصوصی
                </span>
              )}
            </div>

            {/* Content Area */}
            <div className="p-4 flex flex-col gap-3.5 flex-1 justify-between">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-light-primary/10 flex items-center justify-center shrink-0 ring-2 ring-turquoise-glow/30">
                    <span className="material-symbols-outlined text-[20px] text-light-primary">
                      person
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                      {s.title}
                    </h3>
                    <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      میزبان: {s.host}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950 text-light-primary dark:text-dark-primary text-xs font-bold leading-none shrink-0 border border-turquoise-glow/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-turquoise-glow" />
                  زنده
                </span>
              </div>

              {/* 3-Column Info Strip */}
              <div className="grid grid-cols-3 gap-1 rounded-2xl bg-turquoise-mist/60 dark:bg-dark-surface-container-high/60 border border-turquoise-glow/20 dark:border-dark-outline-variant/30 p-2.5 text-center">
                <div className="flex flex-col">
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    حاضرین
                  </span>
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums">
                    {s.participants} از {s.capacity}
                  </span>
                </div>
                <div className="flex flex-col border-x border-turquoise-glow/20 dark:border-dark-outline-variant/30">
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    سبک تلاوت
                  </span>
                  <span className="text-xs font-bold text-light-primary dark:text-dark-primary truncate px-1">
                    {s.recitationType}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    قاری الگو
                  </span>
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate px-1">
                    {s.favoriteReciter || "آزاد"}
                  </span>
                </div>
              </div>

              {/* Bottom Join Strip */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
                <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  تصویر و صدای زنده جیتسی
                </span>
                <button
                  type="button"
                  onClick={() => handleJoinClick(s)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-colors shadow-xs"
                >
                  <span>ورود به محفل</span>
                  <span className="material-symbols-outlined text-[14px]">north_west</span>
                </button>
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Password Modal for Protected Sessions */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-light-surface dark:bg-dark-surface p-6 border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-light-outline-variant/30 pb-3">
              <h3 className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                رمز عبور محفل
              </h3>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="w-7 h-7 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              محفل «{selectedSession.title}» خصوصی است. لطفاً رمز عبور را وارد کنید:
            </p>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="رمز عبور..."
              className="w-full rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant px-3 py-2 text-sm text-center"
              dir="ltr"
            />

            {passwordError && (
              <p className="text-xs text-light-error font-medium text-center">{passwordError}</p>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => executeJoin(selectedSession, password)}
                disabled={joining || !password}
                className="flex-1 py-2 rounded-xl bg-light-primary text-light-on-primary text-xs font-bold disabled:opacity-50"
              >
                {joining ? "در حال ورود..." : "پیوستن به محفل"}
              </button>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                className="px-4 py-2 rounded-xl bg-light-surface-container-low text-xs font-bold text-light-on-surface"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
