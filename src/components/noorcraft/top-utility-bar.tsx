"use client";

import { useNoorStore } from "@/store/noor-store";
import { NoorAvatar } from "./noor-avatar";
import { VerifiedName } from "./verified-badge";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";

export function TopUtilityBar() {
  const user = useNoorStore((s) => s.user);
  const setView = useNoorStore((s) => s.setView);
  const signOut = useNoorStore((s) => s.signOut);
  const setProfileUserId = useNoorStore((s) => s.setProfileUserId);
  const { theme, setTheme } = useTheme();

  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [onlineCount, setOnlineCount] = useState(14);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!user) {
      fetch("/api/stats")
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.stats && typeof d.stats.onlineUsers === "number") {
            setOnlineCount(d.stats.onlineUsers);
          }
        })
        .catch(() => {});
      return;
    }
    fetch("/api/users/online")
      .then((r) => r.json())
      .then((d) => {
        const count = d.totalOnline ?? d.onlineCount;
        if (d.ok && typeof count === "number") setOnlineCount(count);
      })
      .catch(() => {});
  }, [user]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setView("sessions");
    }
  };

  return (
    <header className="w-full flex flex-col gap-3">
      {/* Mobile Top Header (hidden on desktop) */}
      <div className="flex lg:hidden items-center justify-between gap-2 p-1">
        <button
          type="button"
          onClick={() => setView(user ? "dashboard" : "landing")}
          className="inline-flex items-center gap-2"
        >
          <span className="w-9 h-9 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-sm">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              menu_book
            </span>
          </span>
          <div className="flex flex-col text-right">
            <span className="font-headline text-base font-bold text-light-on-surface dark:text-dark-on-surface leading-tight">
              منافسه
            </span>
            <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
              محفل آنلاین قرآن
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {/* Live Indicator */}
          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-turquoise-soft dark:bg-emerald-950/60 border border-turquoise-glow/30 text-light-primary dark:text-dark-primary text-xs font-bold tabular-nums">
            <span className="w-2 h-2 rounded-full bg-turquoise-glow animate-pulse" />
            <span>{onlineCount} قاری آنلاین</span>
          </div>

          {/* Theme switch */}
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="w-8 h-8 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/40 flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[18px]">
              {mounted && theme === "dark" ? "light_mode" : "dark_mode"}
            </span>
          </button>

          {/* User Profile or Login */}
          {user ? (
            <button
              type="button"
              onClick={() => {
                setProfileUserId(null);
                setView("profile");
              }}
              className="relative w-8 h-8 rounded-full overflow-hidden ring-1 ring-turquoise-glow/40"
            >
              <NoorAvatar
                name={user.fullName}
                color={user.avatarColor}
                avatarUrl={user.avatarUrl}
                gender={user.gender}
                size="sm"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setView("auth")}
              className="px-3 py-1 rounded-full bg-light-primary text-light-on-primary text-xs font-bold"
            >
              ورود
            </button>
          )}
        </div>
      </div>

      {/* Desktop Utility Bar */}
      <div className="hidden lg:flex flex-wrap items-center justify-between gap-4">
        {/* Search Bar */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="flex-1 min-w-[280px] max-w-md flex items-center gap-2 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 dark:border-dark-outline-variant/40 px-4 py-2 focus-within:border-light-primary dark:focus-within:border-dark-primary shadow-xs transition-colors"
        >
          <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" aria-hidden="true">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="جستجو در محافل، قاریان و سوره‌ها"
            placeholder="جستجو در محافل، قاریان و سوره‌ها..."
            className="w-full bg-transparent border-none p-0 text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 focus:outline-hidden focus:ring-0"
          />
          <button
            type="submit"
            aria-label="فیلتر"
            className="w-7 h-7 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center shrink-0 hover:bg-turquoise-soft transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              tune
            </span>
          </button>
        </form>

        {/* Date, Active Online & User Info Pill */}
        <div className="flex items-center gap-3">
          {/* Live indicator badge */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-turquoise-soft/80 dark:bg-emerald-950/60 border border-turquoise-glow/30 text-light-primary dark:text-dark-primary text-xs font-bold tabular-nums">
            <span className="w-2 h-2 rounded-full bg-turquoise-glow animate-pulse" />
            <span>{onlineCount} قاری آنلاین</span>
          </div>

          {/* Desktop theme switch */}
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="تغییر حالت شب و روز"
            title={mounted && theme === "dark" ? "حالت روز" : "حالت شب"}
            className="w-9 h-9 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 dark:border-dark-outline-variant/40 flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              {mounted && theme === "dark" ? "light_mode" : "dark_mode"}
            </span>
          </button>

          {/* Credits Badge */}
          {user && (
            <button
              type="button"
              onClick={() => setView("buy-credits")}
              title="موجودی امتیاز نور — کلیک برای شارژ"
              className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container/30 dark:bg-dark-secondary-container/30 border border-accent/40 px-3 py-1.5 text-xs font-bold text-accent hover:bg-light-secondary-container/50 transition-colors tabular-nums"
            >
              <span className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                stars
              </span>
              <span>{user.stats.noorPoints.toLocaleString("fa-IR")} نور</span>
              <span className="w-4 h-4 rounded-full bg-accent text-white flex items-center justify-center text-[11px] font-black">
                +
              </span>
            </button>
          )}

          {/* User Profile Pill & Dropdown */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/50 dark:border-dark-outline-variant/40 pl-3 pr-1.5 py-1 hover:border-light-primary transition-colors"
              >
                <NoorAvatar
                  name={user.fullName}
                  color={user.avatarColor}
                  avatarUrl={user.avatarUrl}
                  gender={user.gender}
                  size="sm"
                  verified={user.verificationStatus === "approved"}
                  rank={user.qariRank}
                />
                <div className="flex flex-col text-right">
                  <VerifiedName
                    name={user.fullName}
                    verified={user.verificationStatus === "approved"}
                    rank={user.qariRank}
                    size={12}
                    className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface leading-tight"
                  />
                  <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant leading-tight">
                    {user.role === "admin" ? "مدیر سیستم" : "قاری فعال"}
                  </span>
                </div>
                <span className="material-symbols-outlined text-[16px] text-light-on-surface-variant">
                  expand_more
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute left-0 mt-2 w-52 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/40 p-2 shadow-xl z-50 flex flex-col gap-1 text-right">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileUserId(null);
                      setView("profile");
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">person</span>
                    پروفایل و کارنامه
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView("dashboard");
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">grid_view</span>
                    داشبورد کاربری
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView("buy-credits");
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                    خرید امتیاز و اعتبار
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView("verification");
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">verified</span>
                    درخواست تیک آبی قاری
                  </button>
                  {user.role === "admin" && (
                    <button
                      type="button"
                      onClick={() => {
                        setView("admin");
                        setUserMenuOpen(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-turquoise-soft dark:hover:bg-emerald-950/50 transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                      پنل مدیریت منافسه
                    </button>
                  )}
                  <div className="my-1 border-t border-light-outline-variant/30 dark:border-dark-outline-variant/30" />
                  <button
                    type="button"
                    onClick={async () => {
                      setUserMenuOpen(false);
                      await fetch("/api/auth/logout", { method: "POST" });
                      signOut();
                      setView("landing");
                    }}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-light-error dark:text-dark-error hover:bg-light-error-container/20 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">logout</span>
                    خروج از حساب
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setView("auth")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-xs font-bold hover:bg-light-primary-container transition-colors shadow-xs"
            >
              <span className="material-symbols-outlined text-[16px]">login</span>
              ورود به محفل
            </button>
          )}

          {/* Create Session CTA Button */}
          {user && (
            <button
              type="button"
              onClick={() => setView("create-session")}
              className="inline-flex items-center gap-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-4 py-2 text-xs font-bold hover:bg-light-primary-container dark:hover:bg-emerald-400 transition-colors shadow-sm"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              تشکیل محفل
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
