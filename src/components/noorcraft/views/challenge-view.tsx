"use client";

import { useState, useEffect, useRef } from "react";
import { useNoorStore } from "@/store/noor-store";
import { useToast } from "@/hooks/use-toast";
import { NoorAvatar } from "../noor-avatar";

interface ChallengeRequest {
  id: string;
  userId: string;
  fullName: string;
  avatarColor: string;
  avatarUrl: string | null;
  gender: string;
  recitationType: string;
  status: "pending" | "matched";
  sessionId?: string;
  createdAt: number;
}

export function ChallengeView() {
  const user = useNoorStore((s) => s.user);
  const setView = useNoorStore((s) => s.setView);
  const setActiveSession = useNoorStore((s) => s.setActiveSession);
  const { toast } = useToast();

  const [mode, setMode] = useState<"speed" | "maqam" | "hifz">("speed");
  const [myChallenge, setMyChallenge] = useState<ChallengeRequest | null>(null);
  const [activeChallenges, setActiveChallenges] = useState<ChallengeRequest[]>([]);
  const [announcing, setAnnouncing] = useState(false);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Poll for active challenges
  const fetchChallenges = async () => {
    try {
      const res = await fetch("/api/challenge", { cache: "no-store" });
      const data = await res.json();
      if (data.ok && Array.isArray(data.challenges)) {
        setActiveChallenges(data.challenges.filter((c: any) => c.status === "pending"));
      }
    } catch {}
  };

  // Poll my challenge
  const fetchMyChallenge = async () => {
    if (!user) return;
    try {
      const res = await fetch("/api/challenge/my", { cache: "no-store" });
      const data = await res.json();
      if (data.ok) {
        if (data.challenge) {
          setMyChallenge(data.challenge);
          if (data.challenge.status === "matched" && data.challenge.sessionId) {
            // Matched! Load session and jump in
            const sessRes = await fetch(`/api/sessions`, { cache: "no-store" });
            const sData = await sessRes.json();
            const found = (sData.sessions || []).find((s: any) => s.id === data.challenge.sessionId);
            if (found) {
              setActiveSession(found);
              setView("session-room");
            }
          }
        } else {
          setMyChallenge(null);
        }
      }
    } catch {}
  };

  useEffect(() => {
    fetchChallenges();
    fetchMyChallenge();
    const interval = setInterval(() => {
      fetchChallenges();
      fetchMyChallenge();
    }, 4000);
    return () => clearInterval(interval);
  }, [user]);

  // Elapsed timer when waiting
  useEffect(() => {
    if (myChallenge && myChallenge.status === "pending") {
      timerRef.current = setInterval(() => {
        setElapsed((prev) => prev + 1);
      }, 1000);
    } else {
      setElapsed(0);
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [myChallenge]);

  const handleLaunchChallenge = async () => {
    if (!user) {
      setView("auth");
      return;
    }
    setAnnouncing(true);
    try {
      const res = await fetch("/api/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recitationType: mode === "maqam" ? "تحقیق" : "ترتیل",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setMyChallenge(data.challenge);
        toast({
          title: "چالش اعلام شد",
          description: "رادار منافسه در حال جستجوی رقیب آنلاین است...",
        });
      } else {
        toast({ title: data.error || "خطا در اعلام چالش", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا در ارتباط با سرور", variant: "destructive" });
    } finally {
      setAnnouncing(false);
    }
  };

  const handleCancelChallenge = async () => {
    if (!myChallenge) return;
    try {
      await fetch(`/api/challenge/${myChallenge.id}/cancel`, { method: "POST" });
      setMyChallenge(null);
      toast({ title: "چالش لغو شد" });
    } catch {}
  };

  const handleAcceptChallenge = async (challengeId: string) => {
    if (!user) {
      setView("auth");
      return;
    }
    setAcceptingId(challengeId);
    try {
      const res = await fetch(`/api/challenge/${challengeId}/accept`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const data = await res.json();
      if (data.ok && data.sessionId) {
        toast({ title: "چالش پذیرفته شد!", description: "در حال انتقال به اتاق مسابقه..." });
        const sessRes = await fetch(`/api/sessions`, { cache: "no-store" });
        const sData = await sessRes.json();
        const found = (sData.sessions || []).find((s: any) => s.id === data.sessionId);
        if (found) {
          setActiveSession(found);
          setView("session-room");
        }
      } else {
        toast({ title: data.error || "خطا در پذیرش چالش", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا در پذیرش چالش", variant: "destructive" });
    } finally {
      setAcceptingId(null);
    }
  };

  // Mock challengers fallback if none pending
  const displayChallenges = activeChallenges.length > 0 ? activeChallenges : [
    {
      id: "mock-chal-1",
      userId: "u1",
      fullName: "محمدحسین رضایی",
      avatarColor: "#146C3B",
      avatarUrl: null,
      gender: "male",
      recitationType: "تحقیق",
      status: "pending" as const,
      createdAt: Date.now() - 35000,
    },
    {
      id: "mock-chal-2",
      userId: "u2",
      fullName: "سید مهدی حسینی",
      avatarColor: "#855400",
      avatarUrl: null,
      gender: "male",
      recitationType: "ترتیل",
      status: "pending" as const,
      createdAt: Date.now() - 60000,
    },
    {
      id: "mock-chal-3",
      userId: "u3",
      fullName: "امیرعلی باقری",
      avatarColor: "#16A34A",
      avatarUrl: null,
      gender: "male",
      recitationType: "تحقیق",
      status: "pending" as const,
      createdAt: Date.now() - 90000,
    },
  ];

  return (
    <div className="flex flex-col gap-6 w-full">
      {/* Hero Spotlight: Challenge Launcher & Live Radar */}
      <section className="relative overflow-hidden rounded-3xl border border-turquoise-glow/30 bg-gradient-to-br from-light-primary via-light-primary-container to-light-primary text-light-on-primary p-6 lg:p-8 shadow-xl">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#16A34A_1px,transparent_1px)] [background-size:20px_20px] opacity-15" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Right Column (7 cols): Challenge Launcher & Mode Picker */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs font-bold leading-none shadow-xs">
                <span className="material-symbols-outlined text-[14px]">bolt</span>
                میدان چالش و رقابت قرآنی
              </span>
              <span className="px-3 py-1 rounded-full bg-turquoise-soft dark:bg-emerald-950 text-light-primary dark:text-dark-primary text-xs font-bold leading-none tabular-nums">
                میانگین یافتن رقیب: ۱۲ ثانیه
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-2xl lg:text-3xl font-bold text-white">
                رقیب هم‌نوای خودت را همین الان پیدا کن!
              </h2>
              <p className="text-xs lg:text-sm text-turquoise-soft">
                سبک تلاوت را انتخاب کن تا رادار هوشمند منافسه نزدیک‌ترین قاری آنلاین هم‌سطح را به اتاق رقابت دو‌نفره دعوت کند.
              </p>
            </div>

            {/* 3 Interactive Mode Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setMode("speed")}
                className={`text-right rounded-2xl p-3 flex flex-col gap-1 transition-all ${
                  mode === "speed"
                    ? "bg-light-secondary-container text-light-on-secondary-container shadow-md scale-102"
                    : "bg-white/10 hover:bg-white/15 text-white border border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="material-symbols-outlined text-[20px]">flash_on</span>
                  <span className="text-[11px] font-bold tabular-nums">۳ دقیقه</span>
                </div>
                <span className="font-bold text-xs">دوئل سرعتی</span>
                <span className="text-[10px] opacity-90">ترتیل ۳ راندی + ۵۰ نور</span>
              </button>

              <button
                type="button"
                onClick={() => setMode("maqam")}
                className={`text-right rounded-2xl p-3 flex flex-col gap-1 transition-all ${
                  mode === "maqam"
                    ? "bg-light-secondary-container text-light-on-secondary-container shadow-md scale-102"
                    : "bg-white/10 hover:bg-white/15 text-white border border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="material-symbols-outlined text-[20px]">graphic_eq</span>
                  <span className="text-[11px] font-bold tabular-nums">۵ دقیقه</span>
                </div>
                <span className="font-bold text-xs">چالش مقامات</span>
                <span className="text-[10px] opacity-90">تحقیق بیات و حجاز</span>
              </button>

              <button
                type="button"
                onClick={() => setMode("hifz")}
                className={`text-right rounded-2xl p-3 flex flex-col gap-1 transition-all ${
                  mode === "hifz"
                    ? "bg-light-secondary-container text-light-on-secondary-container shadow-md scale-102"
                    : "bg-white/10 hover:bg-white/15 text-white border border-white/20"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="material-symbols-outlined text-[20px]">psychology</span>
                  <span className="text-[11px] font-bold tabular-nums">۴ دقیقه</span>
                </div>
                <span className="font-bold text-xs">مسابقه حفظ</span>
                <span className="text-[10px] opacity-90">پرسش و ادامه آیه</span>
              </button>
            </div>

            {/* Launch or Active Waiting Status */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {myChallenge ? (
                <div className="inline-flex items-center gap-3 bg-white/15 rounded-full px-4 py-2 border border-white/30">
                  <span className="w-2.5 h-2.5 rounded-full bg-light-secondary-container animate-ping" />
                  <span className="text-xs font-bold text-white">
                    در حال جستجوی رقیب... ({elapsed} ثانیه)
                  </span>
                  <button
                    type="button"
                    onClick={handleCancelChallenge}
                    className="text-xs font-bold text-light-error bg-white rounded-full px-2.5 py-0.5 hover:bg-red-50"
                  >
                    لغو
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleLaunchChallenge}
                  disabled={announcing}
                  className="inline-flex items-center gap-2 rounded-full bg-light-secondary-container text-light-on-secondary-container px-6 py-3 font-bold text-xs hover:scale-105 transition-transform shadow-lg disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[20px]">radar</span>
                  <span>{announcing ? "در حال ثبت چالش..." : "اعلام چالش و جستجوی رقیب"}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.origin + "?view=challenge");
                  toast({ title: "لینک کپی شد!", description: "لینک دعوت به چالش در کلیپ‌بورد ذخیره شد." });
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/20 text-white px-4 py-2.5 text-xs font-bold hover:bg-white/30 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]">share</span>
                <span>دعوت از دوستان</span>
              </button>
            </div>
          </div>

          {/* Left Column (5 cols): Visual Live Opponent Radar */}
          <div className="lg:col-span-5 flex items-center justify-center py-4">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72 rounded-full border border-turquoise-soft/40 bg-white/5 flex items-center justify-center">
              {/* Concentric Radar Rings */}
              <div className="absolute inset-4 rounded-full border border-turquoise-soft/30 animate-pulse" />
              <div className="absolute inset-12 rounded-full border border-light-secondary-container/40" />
              <div className="absolute inset-20 rounded-full border border-white/20" />

              {/* Sweeping radar scanner line */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-turquoise-glow/30 to-transparent animate-spin origin-center" style={{ animationDuration: "6s" }} />

              {/* Center User Avatar */}
              <div className="relative z-10 w-16 h-16 rounded-full bg-white p-1 shadow-xl ring-4 ring-turquoise-glow">
                <NoorAvatar
                  name={user?.fullName || "شما"}
                  color={user?.avatarColor || "#146C3B"}
                  avatarUrl={user?.avatarUrl}
                  gender={user?.gender}
                  size="md"
                />
              </div>

              {/* Blips of Online Reciters */}
              <div className="absolute top-4 right-10 flex items-center gap-1.5 rounded-full bg-white/95 text-light-primary px-2 py-0.5 text-[10px] font-bold shadow-md">
                <span className="w-2 h-2 rounded-full bg-turquoise-glow" />
                <span>محمد طاهری (سطح ۳)</span>
              </div>

              <div className="absolute bottom-6 left-8 flex items-center gap-1.5 rounded-full bg-white/95 text-light-primary px-2 py-0.5 text-[10px] font-bold shadow-md">
                <span className="w-2 h-2 rounded-full bg-accent" />
                <span>امیرحسین (سطح ۴)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Challengers Waiting in Lobby */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
              قاریان در انتظار مسابقه
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-turquoise-soft text-light-primary text-xs font-bold tabular-nums">
              {displayChallenges.length} آماده رقابت
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {displayChallenges.map((c) => (
            <div
              key={c.id}
              className="rounded-3xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-4 flex flex-col justify-between gap-3 shadow-xs hover:border-light-primary transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <NoorAvatar
                    name={c.fullName}
                    color={c.avatarColor}
                    avatarUrl={c.avatarUrl}
                    gender={c.gender}
                    size="md"
                  />
                  <div className="flex flex-col">
                    <span className="font-bold text-xs text-light-on-surface dark:text-dark-on-surface">
                      {c.fullName}
                    </span>
                    <span className="text-[10px] text-light-on-surface-variant">
                      سبک: {c.recitationType}
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-turquoise-soft text-light-primary text-[10px] font-bold">
                  آماده دوئل
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/30">
                <span className="text-[11px] text-light-on-surface-variant">
                  جایزه: ۵۰ امتیاز نور
                </span>
                <button
                  type="button"
                  onClick={() => handleAcceptChallenge(c.id)}
                  disabled={acceptingId === c.id || c.userId === user?.id}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-colors disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-[14px]">swords</span>
                  <span>{acceptingId === c.id ? "در حال اتصال..." : "قبول چالش"}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
