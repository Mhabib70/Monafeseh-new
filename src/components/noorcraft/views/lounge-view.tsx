"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useNoorStore } from "@/store/noor-store";
import { useToast } from "@/hooks/use-toast";
import type { Lounge, LoungeCategory } from "@/lib/noorcraft/types";

const CATEGORY_ITEMS: { key: LoungeCategory | "all"; label: string; icon: string; count?: number }[] = [
  { key: "all", label: "همه تالارها", icon: "all_inclusive" },
  { key: "reciter-fans", label: "هواداران قاری", icon: "mic" },
  { key: "maqam-lovers", label: "علاقمندان مقام و الحان", icon: "music_note" },
  { key: "city-group", label: "جلسات و گروه‌های استانی", icon: "location_on" },
  { key: "skill-group", label: "تجوید و صوت مهارتی", icon: "menu_book" },
  { key: "age-group", label: "حفاظ و گروه‌های سنی", icon: "groups" },
  { key: "general", label: "گفتگوی عمومی", icon: "forum" },
];

export function LoungeView() {
  const setView = useNoorStore((s) => s.setView);
  const user = useNoorStore((s) => s.user);
  const { toast } = useToast();

  const [filter, setFilter] = useState<LoungeCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [apiLounges, setApiLounges] = useState<Lounge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);

  // New lounge form
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState<LoungeCategory>("general");
  const [newGender, setNewGender] = useState<"all" | "male" | "female">("all");

  async function refreshLounges() {
    try {
      const res = await fetch("/api/lounges", { cache: "no-store" });
      const d = await res.json();
      if (d.ok && Array.isArray(d.lounges)) setApiLounges(d.lounges);
    } catch {}
  }

  useEffect(() => {
    refreshLounges().finally(() => setLoading(false));
    const interval = setInterval(refreshLounges, 10000);
    return () => clearInterval(interval);
  }, []);

  async function handleCreateLounge() {
    if (!newName.trim() || !newDesc.trim()) {
      toast({
        title: "اطلاعات ناقص",
        description: "نام و توضیحات تالار الزامی است",
        variant: "destructive",
      });
      return;
    }
    setCreating(true);
    try {
      const res = await fetch("/api/lounges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          description: newDesc.trim(),
          category: newCategory,
          genderRestriction: newGender,
          color: "#005229",
        }),
      });
      const data = await res.json();
      if (data.ok) {
        toast({
          title: "تالار ساخته شد! 🎉",
          description: `تالار «${newName}» با موفقیت ایجاد شد.`,
        });
        setNewName("");
        setNewDesc("");
        setNewCategory("general");
        setShowCreateModal(false);
        await refreshLounges();
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      toast({
        title: "خطا در ساخت تالار",
        description: err.message || "لطفاً دوباره تلاش کنید",
        variant: "destructive",
      });
    } finally {
      setCreating(false);
    }
  }

  const filtered = useMemo(() => {
    return apiLounges.filter((l) => {
      if (filter !== "all" && l.category !== filter) return false;
      if (search && !`${l.name} ${l.description} ${(l.tags || []).join(" ")}`.includes(search)) {
        return false;
      }
      return true;
    });
  }, [filter, search, apiLounges]);

  const totalOnline = apiLounges.reduce((sum, l) => sum + (l.onlineCount || 0), 0);
  const totalMembers = apiLounges.reduce((sum, l) => sum + (l.memberCount || 0), 0);

  function handleJoinLounge(lounge: Lounge) {
    if (
      lounge.genderRestriction &&
      lounge.genderRestriction !== "all" &&
      user &&
      user.gender &&
      lounge.genderRestriction !== user.gender
    ) {
      toast({
        title: "دسترسی محدود",
        description: `این تالار ویژه ${lounge.genderRestriction === "male" ? "آقایان" : "بانوان"} است.`,
        variant: "destructive",
      });
      return;
    }
    try {
      const map = JSON.parse(localStorage.getItem("lounge-lastSeen") ?? "{}");
      map[lounge.id] = Date.now();
      localStorage.setItem("lounge-lastSeen", JSON.stringify(map));
    } catch {}
    localStorage.setItem("currentLoungeId", lounge.id);
    setView("lounge-room");
  }

  return (
    <div className="w-full flex flex-col gap-6" dir="rtl">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-[26px]">forum</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface">
                تالار گفتگوی قاریان
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 border border-turquoise-glow/30 text-light-primary dark:text-dark-primary text-xs font-bold tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-turquoise-glow animate-pulse" />
                {totalOnline} آنلاین
              </span>
            </div>
            <p className="text-xs sm:text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
              با قاریان هم‌علاقه گفتگو کنید، نکات تجویدی بپرسید و به محافل دعوت کنید
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs sm:text-sm font-bold shadow-md hover:bg-light-primary-container transition-all"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>ایجاد تالار جدید</span>
          </button>
        </div>
      </div>

      {/* 3-Column Spatial Grid (Mockup _14) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column (3 cols in RTL): Categories + Qaris List */}
        <div className="lg:col-span-3 flex flex-col gap-4 order-2 lg:order-1">
          {/* Categories Card */}
          <div className="rounded-2xl bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 p-4 backdrop-blur-md">
            <h2 className="font-title text-sm font-bold text-light-on-surface dark:text-dark-on-surface mb-3 flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">
                category
              </span>
              دسته‌بندی تالارها
            </h2>
            <div className="flex flex-col gap-1">
              {CATEGORY_ITEMS.map((item) => {
                const active = filter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFilter(item.key)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all text-right ${
                      active
                        ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-xs"
                        : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-[16px]">{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Guidelines Card */}
          <div className="rounded-2xl bg-turquoise-mist/60 dark:bg-emerald-950/20 border border-turquoise-glow/30 p-4">
            <div className="flex items-center gap-2 text-light-primary dark:text-dark-primary font-bold text-xs mb-2">
              <span className="material-symbols-outlined text-[18px]">verified_user</span>
              <span>اخلاق تلاوت در تالار</span>
            </div>
            <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              احترام متقابل به سبک‌ها و الحان مختلف و نقد منصفانه از اصول منافسه است. فایل‌های صوتی تلاوت خود را به اشتراک بگذارید.
            </p>
          </div>
        </div>

        {/* Center Column (5 cols): Search, Feed & Discussions */}
        <div className="lg:col-span-5 flex flex-col gap-4 order-1 lg:order-2">
          {/* Search Input */}
          <div className="flex items-center gap-2 rounded-full bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/80 border border-light-outline-variant/40 dark:border-dark-outline-variant/30 px-4 py-2 shadow-xs">
            <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant">search</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجو در نام و موضوع تالارها..."
              className="w-full bg-transparent border-none text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 focus:outline-hidden"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="text-light-on-surface-variant hover:text-light-on-surface text-xs"
              >
                پاک کردن
              </button>
            )}
          </div>

          {/* Lounges List */}
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-light-on-surface-variant">
              <span className="material-symbols-outlined text-[32px] animate-spin text-light-primary dark:text-dark-primary">
                progress_activity
              </span>
              <span className="text-xs mt-2">در حال بارگذاری تالارها...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-light-surface-container-lowest/60 dark:bg-dark-surface-container/60 border border-dashed border-light-outline-variant/40">
              <span className="material-symbols-outlined text-[40px] text-light-on-surface-variant/50">
                speaker_notes_off
              </span>
              <p className="font-bold text-sm text-light-on-surface dark:text-dark-on-surface mt-2">
                تالاری با این مشخصات یافت نشد
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="mt-3 px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold"
              >
                ساخت اولین تالار
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filtered.map((lounge) => {
                const isVoiceActive = lounge.onlineCount > 0;
                return (
                  <div
                    key={lounge.id}
                    className="p-4 rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/30 dark:border-dark-outline-variant/30 hover:border-turquoise-glow/40 transition-all shadow-xs flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined text-[22px]">
                            {lounge.category === "reciter-fans"
                              ? "mic"
                              : lounge.category === "maqam-lovers"
                              ? "music_note"
                              : lounge.category === "city-group"
                              ? "location_on"
                              : "forum"}
                          </span>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-title text-sm sm:text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                              {lounge.name}
                            </h3>
                            {lounge.genderRestriction && lounge.genderRestriction !== "all" && (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-light-secondary-container/40 text-light-on-secondary-container font-semibold">
                                {lounge.genderRestriction === "male" ? "ویژه آقایان" : "ویژه بانوان"}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 line-clamp-2">
                            {lounge.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isVoiceActive ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-turquoise-soft text-light-primary text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-turquoise-glow animate-ping" />
                            فعال
                          </span>
                        ) : (
                          <span className="text-[10px] text-light-on-surface-variant/70">آرام</span>
                        )}
                      </div>
                    </div>

                    {/* Last message preview */}
                    {lounge.lastMessage && (
                      <div className="px-3 py-2 rounded-xl bg-light-surface-container-low/70 dark:bg-dark-surface-container-high/70 text-xs flex items-center justify-between text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        <div className="flex items-center gap-1.5 truncate">
                          <span className="font-bold text-light-on-surface dark:text-dark-on-surface">
                            {lounge.lastMessage.senderName}:
                          </span>
                          <span className="truncate">{lounge.lastMessage.text}</span>
                        </div>
                        <span className="text-[10px] shrink-0 mr-2">
                          {new Date(lounge.lastMessage.at).toLocaleTimeString("fa-IR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                    )}

                    {/* Bottom action row */}
                    <div className="flex items-center justify-between pt-1 border-t border-light-outline-variant/20 dark:border-dark-outline-variant/20">
                      <div className="flex items-center gap-3 text-xs text-light-on-surface-variant">
                        <span className="inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">group</span>
                          {lounge.memberCount} عضو
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="material-symbols-outlined text-[14px]">headset</span>
                          {lounge.onlineCount} آنلاین
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleJoinLounge(lounge)}
                        className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-colors"
                      >
                        <span>ورود به تالار</span>
                        <span className="material-symbols-outlined text-[14px]">arrow_back</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column (4 cols in RTL): Active Voice Lounges & Live Stage */}
        <div className="lg:col-span-4 flex flex-col gap-4 order-3">
          {/* Active Voice Lounges Card (Mockup _14 Right Panel) */}
          <div className="rounded-2xl bg-gradient-to-br from-light-surface-container-lowest to-turquoise-mist/40 dark:from-dark-surface-container dark:to-emerald-950/20 border border-turquoise-glow/30 p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-turquoise-glow animate-pulse" />
                <h2 className="font-title text-base font-bold text-light-on-surface dark:text-dark-on-surface">
                  اتاق‌های صوتی زنده
                </h2>
              </div>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 text-light-primary dark:text-dark-primary font-bold">
                گفتگوی زنده
              </span>
            </div>

            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
              در تالارهای صوتی، قاریان به نوبت تلاوت می‌کنند، نکات تجویدی را هم‌افزایی می‌کنند و از اساتید راهنمایی می‌گیرند.
            </p>

            {/* Featured Active Lounge Room */}
            {filtered.length > 0 && (
              <div className="p-4 rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant/30 dark:border-dark-outline-variant/30 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate">
                    {filtered[0].name}
                  </span>
                  <span className="text-[11px] text-light-primary dark:text-dark-primary font-bold">
                    {filtered[0].onlineCount} نفر در حال گفتگو
                  </span>
                </div>

                {/* Animated Audio Wave graphic */}
                <div className="flex items-center justify-center gap-1 h-8 px-4 rounded-lg bg-turquoise-mist/50 dark:bg-dark-surface-container">
                  {[40, 75, 55, 90, 60, 85, 45, 95, 70, 50, 80, 65].map((h, i) => (
                    <span
                      key={i}
                      className="w-1 bg-light-primary dark:bg-dark-primary rounded-full animate-pulse"
                      style={{
                        height: `${h}%`,
                        animationDuration: `${0.6 + (i % 4) * 0.2}s`,
                      }}
                    />
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleJoinLounge(filtered[0])}
                  className="w-full py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <span className="material-symbols-outlined text-[16px]">mic</span>
                  <span>پیوستن به گفتگوی صوتی</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Lounge Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md rounded-3xl bg-light-surface dark:bg-dark-surface border border-light-outline-variant/40 dark:border-dark-outline-variant/30 p-6 shadow-2xl flex flex-col gap-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary">
                    add_comment
                  </span>
                  <h3 className="font-headline text-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                    ایجاد تالار گفتگوی جدید
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-[18px]">close</span>
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1 text-right">
                  <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    نام تالار
                  </label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="مثال: مجمع قاریان و اساتید خوزستان"
                    className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/40 px-3 py-2 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary"
                  />
                </div>

                <div className="flex flex-col gap-1 text-right">
                  <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    توضیحات تالار
                  </label>
                  <textarea
                    rows={3}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="درباره هدف این تالار بنویسید..."
                    className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/40 px-3 py-2 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary resize-none"
                  />
                </div>

                <div className="flex flex-col gap-1 text-right">
                  <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    دسته‌بندی
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as LoungeCategory)}
                    className="w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/40 px-3 py-2 text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-hidden focus:border-light-primary"
                  >
                    <option value="general">عمومی</option>
                    <option value="reciter-fans">هواداران قاری</option>
                    <option value="maqam-lovers">علاقمندان مقام و الحان</option>
                    <option value="city-group">گروه‌های استانی و شهری</option>
                    <option value="skill-group">تجوید و صوت مهارتی</option>
                    <option value="age-group">حفاظ و گروه‌های سنی</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1 text-right">
                  <label className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface">
                    محدودیت جنسیتی (اختیاری)
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "all", label: "همگانی" },
                      { key: "male", label: "آقایان" },
                      { key: "female", label: "بانوان" },
                    ].map((g) => (
                      <button
                        key={g.key}
                        type="button"
                        onClick={() => setNewGender(g.key as any)}
                        className={`py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          newGender === g.key
                            ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
                            : "bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant hover:bg-light-surface-container"
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  disabled={creating}
                  className="flex-1 py-2 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant text-xs font-bold hover:bg-light-surface-container transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleCreateLounge}
                  disabled={creating}
                  className="flex-1 py-2 rounded-xl bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-colors shadow-sm disabled:opacity-50"
                >
                  {creating ? "در حال ایجاد..." : "ثبت و ایجاد تالار"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
