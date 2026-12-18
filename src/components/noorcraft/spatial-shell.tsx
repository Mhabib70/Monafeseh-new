"use client";

import { ReactNode } from "react";
import { NavigationRail } from "./navigation-rail";
import { TopUtilityBar } from "./top-utility-bar";
import { BottomNav } from "./bottom-nav";
import { useNoorStore } from "@/store/noor-store";

interface SpatialShellProps {
  children: ReactNode;
}

export function SpatialShell({ children }: SpatialShellProps) {
  const view = useNoorStore((s) => s.view);
  const user = useNoorStore((s) => s.user);

  // Immersive views like session room or admin panel can occupy full space
  const isImmersive = view === "session-room" || view === "admin";

  return (
    <div className="relative min-h-screen bg-gradient-to-br from-turquoise-mist via-light-surface to-turquoise-soft dark:from-dark-background dark:via-dark-surface dark:to-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface font-body antialiased overflow-x-clip p-2 sm:p-4 lg:p-6 flex flex-col justify-between">
      {/* Ambient Halos */}
      <div
        className="pointer-events-none fixed -top-24 -right-24 w-96 h-96 rounded-full bg-turquoise-soft/80 dark:bg-emerald-950/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-1/3 left-1/3 w-[420px] h-[420px] rounded-full bg-turquoise-glow/15 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed -bottom-24 -left-24 w-96 h-96 rounded-full bg-turquoise-soft/80 dark:bg-emerald-950/40 blur-3xl"
        aria-hidden="true"
      />

      {/* Main Frosted Spatial Shell */}
      <div className="relative z-10 w-full max-w-[1400px] mx-auto min-h-[calc(100vh-2rem)] rounded-2xl sm:rounded-3xl bg-light-surface/85 dark:bg-dark-surface/85 backdrop-blur-md border border-light-surface-container-lowest dark:border-dark-surface-container-low p-3 sm:p-5 lg:p-6 flex gap-4 lg:gap-6 shadow-xl">
        {/* Slim Vertical Navigation Rail (Right side in RTL) */}
        {!isImmersive && <NavigationRail />}

        {/* Workspace Content Area */}
        <div className="flex-1 min-w-0 flex flex-col gap-5 sm:gap-6 pb-16 lg:pb-0">
          {!isImmersive && <TopUtilityBar />}
          <main className="flex-1 min-w-0 flex flex-col">{children}</main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      {!isImmersive && <BottomNav />}
    </div>
  );
}
