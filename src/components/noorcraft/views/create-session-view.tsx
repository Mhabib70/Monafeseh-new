"use client";

import { useState } from "react";
import { useNoorStore } from "@/store/noor-store";
import { useToast } from "@/hooks/use-toast";
import type { RecitationType, ReciterNationality } from "@/lib/noorcraft/types";

export function CreateSessionView() {
  const setView = useNoorStore((s) => s.setView);
  const setActiveSession = useNoorStore((s) => s.setActiveSession);
  const user = useNoorStore((s) => s.user);
  const { toast } = useToast();

  const [title, setTitle] = useState("محفل انس با سوره رحمن — شب‌های جمعه");
  const [recitationType, setRecitationType] = useState<RecitationType>("ترتیل");
  const [surah, setSurah] = useState("الرحمن");
  const [favoriteReciter, setFavoriteReciter] = useState("شهریار پرهیزکار");
  const [reciterNationality, setReciterNationality] = useState<ReciterNationality>("iranian");
  const [capacity, setCapacity] = useState<number>(20);
  const [genderRestriction, setGenderRestriction] = useState<"all" | "male" | "female">("all");
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const presets = [
    { title: "محفل انس با سوره رحمن", type: "ترتیل" as const, surah: "الرحمن" },
    { title: "ختم روزانه جزء سی‌ام", type: "ترتیل" as const, surah: "نبأ" },
    { title: "کارگاه الحان و مقامات سوره یوسف", type: "تحقیق" as const, surah: "یوسف" },
    { title: "محفل تلاوت مجلسی سوره مریم", type: "تحقیق" as const, surah: "مریم" },
  ];

  const applyPreset = (p: typeof presets[0]) => {
    setTitle(p.title);
    setRecitationType(p.type);
    setSurah(p.surah);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast({ title: "عنوان محفل الزامی است", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        recitationType,
        reciterNationality,
        favoriteReciter,
        surah,
        capacity,
        genderRestriction,
        passwordProtected: isPrivate,
        password: isPrivate ? password : null,
      };

      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!data.ok) {
        toast({
          title: "خطا در ایجاد محفل",
          description: data.error || "لطفاً دوباره تلاش کنید",
          variant: "destructive",
        });
        setSubmitting(false);
        return;
      }

      toast({
        title: "محفل با موفقیت تشکیل شد",
        description: "در حال انتقال به اتاق پخش زنده...",
      });
      setActiveSession(data.session);
      setView("session-room");
    } catch {
      toast({
        title: "خطای ارتباط با سرور",
        description: "لطفاً اتصال اینترنت خود را بررسی کنید",
        variant: "destructive",
      });
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("sessions")}
              className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant hover:text-light-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
            <h1 className="font-headline text-2xl lg:text-3xl font-bold text-light-on-surface dark:text-dark-on-surface">
              تشکیل محفل آنلاین
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            محفل زنده تلاوت خود را تنظیم کنید، قاریان را دعوت کنید و با همراهی همگان تلاوت کنید
          </p>
        </div>

        <button
          type="button"
          onClick={() => setView("sessions")}
          className="text-xs font-bold text-light-primary dark:text-dark-primary hover:underline"
        >
          بازگشت به محافل
        </button>
      </section>

      {/* Main Form Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border border-turquoise-glow/20 dark:border-dark-outline-variant/40 p-5 sm:p-7 flex flex-col gap-6 shadow-sm"
      >
        {/* 1. Title & Preset Buttons */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <label className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">
                edit_note
              </span>
              عنوان و موضوع محفل
            </label>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              انتخاب الگوی آماده یا نام دلخواه
            </span>
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثال: محفل انس با سوره رحمن..."
            className="w-full rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 dark:border-dark-outline-variant/50 px-4 py-2.5 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary transition-colors"
            required
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {presets.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => applyPreset(p)}
                className={`py-2 px-2.5 rounded-xl text-xs font-semibold text-center transition-colors truncate ${
                  title === p.title
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                    : "bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface hover:border-turquoise-glow"
                }`}
              >
                {p.title.split(" ")[0]} {p.title.split(" ")[1]}
              </button>
            ))}
          </div>
        </div>

        {/* 2. Recitation Style (4 Cards) */}
        <div className="flex flex-col gap-2.5">
          <label className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">
              graphic_eq
            </span>
            سبک تلاوت و محور جلسه
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRecitationType("ترتیل");
                setFavoriteReciter("شهریار پرهیزکار");
              }}
              className={`text-right rounded-2xl p-3 flex flex-col gap-1.5 transition-all ${
                recitationType === "ترتیل"
                  ? "bg-turquoise-soft/80 dark:bg-emerald-950/70 border-2 border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary"
                  : "bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 hover:border-light-primary"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-light-primary text-light-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">record_voice_over</span>
                </span>
                {recitationType === "ترتیل" && (
                  <span className="material-symbols-outlined text-[18px] text-light-primary">
                    check_circle
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">ترتیل جمعی</span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">نوبتی و روان</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setRecitationType("تحقیق");
                setFavoriteReciter("عبدالباسط محمد عبدالصمد");
              }}
              className={`text-right rounded-2xl p-3 flex flex-col gap-1.5 transition-all ${
                recitationType === "تحقیق"
                  ? "bg-turquoise-soft/80 dark:bg-emerald-950/70 border-2 border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary"
                  : "bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 hover:border-light-primary"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-turquoise-mist dark:bg-emerald-950 text-light-primary dark:text-dark-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">music_note</span>
                </span>
                {recitationType === "تحقیق" && (
                  <span className="material-symbols-outlined text-[18px] text-light-primary">
                    check_circle
                  </span>
                )}
              </div>
              <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">تحقیق تخصصی</span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">مقامات و الحان</span>
            </button>

            <button
              type="button"
              onClick={() => setRecitationType("ترتیل")}
              className="text-right rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 p-3 flex flex-col gap-1.5 hover:border-light-primary transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-turquoise-mist dark:bg-emerald-950 text-light-primary dark:text-dark-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">auto_stories</span>
                </span>
              </div>
              <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">انس و تدبر</span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">همراه با شرح آیات</span>
            </button>

            <button
              type="button"
              onClick={() => setRecitationType("تحقیق")}
              className="text-right rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 p-3 flex flex-col gap-1.5 hover:border-light-primary transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="w-8 h-8 rounded-xl bg-turquoise-mist dark:bg-emerald-950 text-light-primary dark:text-dark-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px]">school</span>
                </span>
              </div>
              <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">تصحیح تجوید</span>
              <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">اصلاح مخارج و صفات</span>
            </button>
          </div>
        </div>

        {/* 3. Surah & Reciter Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              سوره محفل
            </label>
            <select
              value={surah}
              onChange={(e) => setSurah(e.target.value)}
              className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 px-3.5 py-2.5 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary"
            >
              <option value="الرحمن">سوره الرحمن (۵۵)</option>
              <option value="یس">سوره یس (۳۶)</option>
              <option value="واقعه">سوره واقعه (۵۶)</option>
              <option value="یوسف">سوره یوسف (۱۲)</option>
              <option value="مریم">سوره مریم (۱۹)</option>
              <option value="ملک">سوره ملک (۶۷)</option>
              <option value="فجر">سوره فجر (۸۹)</option>
              <option value="نبأ">سوره نبأ (جزء ۳۰)</option>
              <option value="کهف">سوره کهف (۱۸)</option>
              <option value="انسان">سوره انسان (۷۶)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              قاری الگو / سبک
            </label>
            <input
              type="text"
              value={favoriteReciter}
              onChange={(e) => setFavoriteReciter(e.target.value)}
              placeholder="مثال: عبدالباسط، پرهیزکار..."
              className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 px-3.5 py-2.5 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              ظرفیت اتاق
            </label>
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-1">
              {[10, 15, 20, 30].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCapacity(c)}
                  className={`py-1.5 rounded-xl text-xs font-bold transition-colors tabular-nums ${
                    capacity === c
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                      : "text-light-on-surface dark:text-dark-on-surface hover:text-light-primary"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Gender restriction & Private options */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
              محدودیت جنسیت
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-high p-1">
              {[
                { key: "all", label: "همه" },
                { key: "male", label: "برادران" },
                { key: "female", label: "خواهران" },
              ].map((g) => (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => setGenderRestriction(g.key as any)}
                  className={`py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    genderRestriction === g.key
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs"
                      : "text-light-on-surface dark:text-dark-on-surface hover:text-light-primary"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                محفل خصوصی با رمز عبور
              </label>
              <input
                type="checkbox"
                checked={isPrivate}
                onChange={(e) => setIsPrivate(e.target.checked)}
                className="w-4 h-4 rounded text-light-primary"
              />
            </div>
            {isPrivate && (
              <input
                type="text"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="رمز عبور ورود به جلسه..."
                className="rounded-2xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/50 dark:border-dark-outline-variant/50 px-3.5 py-2 text-xs text-light-on-surface dark:text-dark-on-surface"
                dir="ltr"
                required={isPrivate}
              />
            )}
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-between gap-4 pt-4 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30">
          <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            با شروع جلسه، اتاق صوتی-تصویری جیتسی بلافاصله فعال می‌شود.
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-all shadow-md hover:scale-105 disabled:opacity-50 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">play_circle</span>
            <span>{submitting ? "در حال ایجاد محفل..." : "ایجاد و آغاز محفل آنلاین"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
