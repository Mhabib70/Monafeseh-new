"use client";

import { useNoorStore } from "@/store/noor-store";
import type { ViewName } from "@/lib/noorcraft/types";

function tap() {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(8);
    } catch {}
  }
}

export function BottomNav() {
  const user = useNoorStore((s) => s.user);
  const view = useNoorStore((s) => s.view);
  const setView = useNoorStore((s) => s.setView);
  const setProfileUserId = useNoorStore((s) => s.setProfileUserId);

  const go = (v: ViewName) => {
    tap();
    if (v === "profile") setProfileUserId(null);
    setView(v);
  };

  const isCurrent = (v: ViewName) => {
    if (v === "dashboard" && (view === "dashboard" || view === "landing" || view === "feed")) return true;
    if (v === "lounge" && (view === "lounge" || view === "lounge-room")) return true;
    if (v === "sessions" && (view === "sessions" || view === "session-room")) return true;
    return view === v;
  };

  const items: { key: string; label: string; icon: string; view: ViewName }[] = [
    { key: "home", label: "خانه", icon: "grid_view", view: user ? "dashboard" : "landing" },
    { key: "sessions", label: "محافل", icon: "podcasts", view: "sessions" },
    { key: "challenge", label: "چالش", icon: "emoji_events", view: user ? "challenge" : "auth" },
    { key: "lounge", label: "تالار", icon: "forum", view: user ? "lounge" : "auth" },
    { key: "profile", label: "پروفایل", icon: "person", view: user ? "profile" : "auth" },
  ];

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden"
      aria-label="ناوبری اصلی موبایل"
    >
      <div className="bg-light-surface-container-lowest/95 dark:bg-dark-surface-container/95 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40 px-3 pt-1.5 pb-safe backdrop-blur-lg shadow-lg">
        <div className="mx-auto flex max-w-md items-center justify-around">
          {items.map((it) => {
            const active = isCurrent(it.view);
            return (
              <button
                key={it.key}
                type="button"
                onClick={() => go(it.view)}
                aria-label={it.label}
                aria-current={active ? "page" : undefined}
                className={`flex w-16 flex-col items-center gap-1 rounded-xl py-1 transition-all ${
                  active
                    ? "text-light-primary dark:text-dark-primary font-bold scale-105"
                    : "text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[22px]"
                  style={{ fontVariationSettings: active ? "'FILL' 1" : "'FILL' 0" }}
                  aria-hidden="true"
                >
                  {it.icon}
                </span>
                <span className="text-[10px] leading-none">{it.label}</span>
                <span
                  className={`h-1 w-1 rounded-full transition-opacity ${
                    active ? "bg-light-primary dark:bg-dark-primary opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
