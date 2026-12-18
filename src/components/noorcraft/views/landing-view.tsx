"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { AdBanner } from "../ad-banner";
import { useNoorStore } from "@/store/noor-store";

export function LandingView() {
  const setView = useNoorStore((s) => s.setView);
  const user = useNoorStore((s) => s.user);

  const [realStats, setRealStats] = useState<{
    totalUsers: number;
    activeSessions: number;
    totalRecitations: number;
    totalTahmeeds: number;
  } | null>(null);

  useEffect(() => {
    fetch("/api/stats")
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setRealStats(data.stats);
        }
      })
      .catch(() => {});
  }, []);

  function formatNum(n: number): string {
    if (n === 0) return "۰";
    return n.toLocaleString("fa-IR");
  }

  const stats = realStats
    ? [
        { value: formatNum(realStats.totalUsers), plus: true, label: "قاری فعال", icon: "group", tone: "emerald" },
        { value: formatNum(realStats.activeSessions), plus: false, label: "محفل زنده", icon: "podcasts", tone: "gold" },
        { value: formatNum(realStats.totalRecitations), plus: true, label: "تلاوت ثبت‌شده", icon: "mic", tone: "emerald" },
        { value: formatNum(realStats.totalTahmeeds), plus: true, label: "تشویق دریافتی", icon: "favorite", tone: "rose" },
      ]
    : [
        { value: "...", plus: false, label: "قاری فعال", icon: "group", tone: "emerald" },
        { value: "...", plus: false, label: "محفل زنده", icon: "podcasts", tone: "gold" },
        { value: "...", plus: false, label: "تلاوت ثبت‌شده", icon: "mic", tone: "emerald" },
        { value: "...", plus: false, label: "تشویق دریافتی", icon: "favorite", tone: "rose" },
      ];

  const shortcuts = [
    {
      icon: "podcasts",
      title: "محافل زنده",
      desc: "به محافلی که اکنون در حال تلاوت هستند بپیوندید",
      cta: "مشاهده محافل",
      action: () => setView("sessions"),
      highlight: false,
    },
    {
      icon: "emoji_events",
      title: "چالش منافسه",
      desc: "رقیب هم‌سطح پیدا کنید و در فضایی دوستانه تلاوت کنید",
      cta: user ? "شروع چالش" : "ورود و رقابت",
      action: () => setView(user ? "challenge" : "auth"),
      highlight: true,
    },
    {
      icon: "add_circle",
      title: "تشکیل محفل",
      desc: "محفل اختصاصی یا عمومی بسازید و دوستانتان را دعوت کنید",
      cta: user ? "ایجاد محفل" : "ورود",
      action: () => setView(user ? "create-session" : "auth"),
      highlight: false,
    },
    {
      icon: "forum",
      title: "تالار گفتگو",
      desc: "با قاریان هم‌علاقه گفت‌وگو کنید و نکات تجویدی بپرسید",
      cta: "ورود به تالار",
      action: () => setView(user ? "lounge" : "auth"),
      highlight: false,
    },
    {
      icon: "school",
      title: "اساتید و قاریان",
      desc: "رزرو جلسات خصوصی و دریافت بازخورد از اساتید برجسته",
      cta: "فهرست اساتید",
      action: () => setView(user ? "masters" : "auth"),
      highlight: false,
    },
    {
      icon: "article",
      title: "بلاگ و یادداشت‌ها",
      desc: "یادداشت‌ها، نکات فنی تلاوت و تجربه‌های زیسته قاریان",
      cta: "مطالعه مقالات",
      action: () => setView("blog"),
      highlight: false,
    },
  ];

  return (
    <div className="w-full flex flex-col gap-6 pb-8" dir="rtl">
      {/* ─── Hero Section ─── */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-light-primary via-light-primary-container to-emerald-900 text-light-on-primary p-6 sm:p-10 shadow-lg"
      >
        {/* Subtle decorative halos */}
        <div
          className="pointer-events-none absolute -top-20 -left-20 w-72 h-72 rounded-full bg-light-secondary-container/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-1/4 w-64 h-64 rounded-full bg-turquoise-glow/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Hero Right Copy (7 cols) */}
          <div className="lg:col-span-7 flex flex-col gap-5 text-right">
            <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-xs font-bold shadow-xs">
              <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                local_fire_department
              </span>
              <span>فصل تازه‌ای از محافل و منافسه‌های قرآنی</span>
            </div>

            <h1 className="font-headline text-3xl sm:text-5xl font-bold leading-tight">
              محفلی برای{" "}
              <span className="text-light-secondary-container">منافسه قرآن کریم</span>
            </h1>

            <p className="text-sm sm:text-base text-turquoise-mist/90 leading-relaxed max-w-2xl">
              قاریان قرآن از سراسر جهان در محافل زنده جمع می‌شوند؛ به‌نوبت تلاوت می‌کنند و یکدیگر را
              تشویق می‌کنند تا با کلام وحی لحظات نورانی و پرنشاطی را تجربه کنند.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {!user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setView("auth")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-secondary-container text-light-on-secondary-container text-sm font-bold hover:brightness-105 transition-all shadow-md"
                  >
                    <span className="material-symbols-outlined text-[20px]">login</span>
                    <span>ورود / ثبت‌نام سریع</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("sessions")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-sm font-bold transition-all backdrop-blur-sm"
                  >
                    <span className="material-symbols-outlined text-[20px]">podcasts</span>
                    <span>مشاهده محفل‌های زنده</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setView("create-session")}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-secondary-container text-light-on-secondary-container text-sm font-bold hover:brightness-105 transition-all shadow-md"
                  >
                    <span className="material-symbols-outlined text-[20px]">videocam</span>
                    <span>تشکیل محفل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("challenge")}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/15 hover:bg-white/25 text-white border border-white/25 text-sm font-bold transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">emoji_events</span>
                    <span>چالش منافسه</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("sessions")}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm font-bold transition-all"
                  >
                    <span className="material-symbols-outlined text-[20px]">podcasts</span>
                    <span>محافل زنده</span>
                  </button>
                </>
              )}
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap items-center gap-2.5 pt-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-turquoise-mist">
                <span className="material-symbols-outlined text-[16px] text-dark-primary">verified_user</span>
                کاملاً رایگان
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-turquoise-mist">
                <span className="material-symbols-outlined text-[16px] text-light-secondary-container">bolt</span>
                عضویت در کمتر از یک دقیقه
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 border border-white/15 text-turquoise-mist">
                <span className="material-symbols-outlined text-[16px] text-dark-primary">videocam</span>
                صدا و تصویر بی‌واسطه
              </span>
            </div>
          </div>

          {/* Hero Left Showcase Verse Card (5 cols) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-6 flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-light-secondary-container/20 border border-light-secondary-container/40 flex items-center justify-center text-light-secondary-container">
                <span className="material-symbols-outlined text-[26px]">menu_book</span>
              </div>
              <p className="font-quran text-xl sm:text-2xl leading-loose text-white">
                وَقُرْآنًا فَرَقْنَاهُ لِتَقْرَأَهُ عَلَى النَّاسِ عَلَىٰ مُكْثٍ
              </p>
              <p className="text-xs sm:text-sm text-turquoise-mist/90">
                «و قرآنی که بخش‌بندی کردیم تا آن را با آرامش بر مردم بخوانی»
              </p>
              <span className="text-[11px] text-light-secondary-container font-bold">
                سوره‌ی اسراء — آیه‌ی ۱۰۶
              </span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ─── Ad Banner: Leaderboard ─── */}
      <AdBanner slot="landing-top" size="leaderboard" />

      {/* ─── Real-Time Platform Stats Bento Grid ─── */}
      <section aria-label="آمار لحظه‌ای منافسه" className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {stats.map((s, idx) => (
          <div
            key={idx}
            className="rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-4 flex items-center gap-3.5 shadow-xs"
          >
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                s.tone === "gold"
                  ? "bg-light-secondary-container/30 text-accent"
                  : s.tone === "rose"
                  ? "bg-light-tertiary-container/15 text-light-tertiary dark:text-dark-tertiary"
                  : "bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
              }`}
            >
              <span className="material-symbols-outlined text-[22px]">{s.icon}</span>
            </div>
            <div className="min-w-0 flex flex-col">
              <span
                className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface tabular-nums"
                dir="ltr"
              >
                {s.plus ? `+${s.value}` : s.value}
              </span>
              <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {s.label}
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* ─── Ad Banner: Mid-1 ─── */}
      <AdBanner slot="landing-mid-1" size="rectangle" />

      {/* ─── Quick Access Shortcuts Grid ─── */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
              از اینجا شروع کنید
            </h2>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              همه بخش‌های قرآنی و رقابتی منافسه در دسترس شماست
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shortcuts.map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={item.action}
              className={`group relative text-right rounded-2xl p-5 border transition-all duration-150 hover:-translate-y-0.5 shadow-xs flex flex-col justify-between gap-4 ${
                item.highlight
                  ? "bg-gradient-to-br from-light-primary/10 via-light-surface-container-lowest to-light-secondary-container/20 dark:from-emerald-950/50 dark:via-dark-surface-container dark:to-amber-950/30 border-accent/40 hover:border-accent"
                  : "bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border-light-outline-variant/30 dark:border-dark-outline-variant/30 hover:border-turquoise-glow/50"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                    item.highlight
                      ? "bg-light-secondary-container text-light-on-secondary-container"
                      : "bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[24px]">{item.icon}</span>
                </div>
                {item.highlight && (
                  <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container text-[11px] font-bold flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">local_fire_department</span>
                    داغ
                  </span>
                )}
              </div>

              <div>
                <h3 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  {item.title}
                </h3>
                <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 leading-relaxed">
                  {item.desc}
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant/20 dark:border-dark-outline-variant/20 text-xs font-bold text-light-primary dark:text-dark-primary">
                <span>{item.cta}</span>
                <span className="material-symbols-outlined text-[16px] group-hover:-translate-x-1 transition-transform">
                  arrow_back
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ─── Ad Banners: Inline & Billboard ─── */}
      <AdBanner slot="landing-mid-2" size="inline" />
      <AdBanner slot="landing-bottom" size="billboard" />
    </div>
  );
}
