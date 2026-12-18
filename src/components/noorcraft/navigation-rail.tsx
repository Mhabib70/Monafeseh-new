"use client";

import { useNoorStore } from "@/store/noor-store";
import type { ViewName } from "@/lib/noorcraft/types";
import { NoorAvatar } from "./noor-avatar";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function NavigationRail() {
  const user = useNoorStore((s) => s.user);
  const view = useNoorStore((s) => s.view);
  const setView = useNoorStore((s) => s.setView);
  const signOut = useNoorStore((s) => s.signOut);
  const setProfileUserId = useNoorStore((s) => s.setProfileUserId);

  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [pendingVerifications, setPendingVerifications] = useState(0);

  useEffect(() => {
    setMounted(true);
    if (user?.role === "admin") {
      fetch("/api/admin/verify", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.ok && d.stats?.pending) setPendingVerifications(d.stats.pending);
        })
        .catch(() => {});
    }
  }, [user]);

  const navItems: {
    key: ViewName;
    label: string;
    icon: string;
    badge?: number;
    requiresAuth?: boolean;
    adminOnly?: boolean;
  }[] = [
    { key: "dashboard", label: "داشبورد", icon: "grid_view" },
    { key: "sessions", label: "محافل زنده", icon: "podcasts" },
    { key: "challenge", label: "چالش منافسه", icon: "emoji_events" },
    { key: "lounge", label: "تالار گفتگو", icon: "forum" },
    { key: "masters", label: "اساتید و قاریان", icon: "school" },
    { key: "blog", label: "بلاگ و مقالات", icon: "article" },
    { key: "create-session", label: "تشکیل محفل", icon: "add_circle" },
    { key: "buy-credits", label: "امتیاز و اعتبار", icon: "account_balance_wallet" },
  ];

  if (user?.role === "admin") {
    navItems.push({
      key: "admin",
      label: "پنل مدیریت",
      icon: "admin_panel_settings",
      badge: pendingVerifications,
      adminOnly: true,
    });
  }

  const isCurrent = (key: ViewName) => {
    if (key === "dashboard" && (view === "dashboard" || view === "landing" || view === "feed")) return true;
    if (key === "lounge" && (view === "lounge" || view === "lounge-room")) return true;
    if (key === "sessions" && (view === "sessions" || view === "session-room")) return true;
    return view === key;
  };

  return (
    <aside
      aria-label="ناوبری اصلی منافسه"
      className="hidden lg:flex sticky top-6 self-start h-[calc(100vh-3rem)] max-h-[840px] w-16 shrink-0 rounded-2xl bg-light-surface-container-lowest/90 dark:bg-dark-surface-container/90 border border-light-outline-variant/40 dark:border-dark-outline-variant/40 py-3 flex-col items-center justify-between gap-3 shadow-sm backdrop-blur-md overflow-y-auto"
    >
      {/* Brand Mark */}
      <div className="flex flex-col items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setView(user ? "dashboard" : "landing")}
          aria-label="صفحه اصلی منافسه"
          className="w-10 h-10 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shadow-md hover:scale-105 transition-transform"
        >
          <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
            menu_book
          </span>
        </button>
      </div>

      {/* Rail Nav Icons */}
      <nav className="flex flex-col items-center gap-1.5">
        {navItems.map((item) => {
          const active = isCurrent(item.key);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                if (!user && (item.key === "dashboard" || item.key === "create-session" || item.key === "challenge")) {
                  setView("auth");
                } else {
                  setView(item.key);
                }
              }}
              title={item.label}
              aria-label={item.label}
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all duration-150 ${
                active
                  ? "bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary shadow-sm"
                  : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high hover:text-light-primary dark:hover:text-dark-primary"
              }`}
            >
              <span
                className="material-symbols-outlined text-[22px]"
                style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                aria-hidden="true"
              >
                {item.icon}
              </span>
              {typeof item.badge === "number" && item.badge > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-light-error text-light-on-error text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Tools & User Avatar */}
      <div className="flex flex-col items-center gap-3">
        {/* Theme Toggle */}
        {mounted && (
          <button
            type="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            aria-label="تغییر حالت شب و روز"
            title={theme === "dark" ? "حالت روز" : "حالت شب"}
            className="w-9 h-9 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high flex items-center justify-center transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {theme === "dark" ? "light_mode" : "dark_mode"}
            </span>
          </button>
        )}

        {/* User Avatar / Profile */}
        {user ? (
          <button
            type="button"
            onClick={() => {
              setProfileUserId(null);
              setView("profile");
            }}
            title={user.fullName}
            aria-label="پروفایل کاربری"
            className="relative group w-10 h-10 rounded-full flex items-center justify-center ring-2 ring-turquoise-glow/30 hover:ring-light-primary transition-all overflow-hidden"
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
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setView("auth")}
            aria-label="ورود به حساب"
            title="ورود به حساب"
            className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center hover:scale-105 transition-transform"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              login
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}
