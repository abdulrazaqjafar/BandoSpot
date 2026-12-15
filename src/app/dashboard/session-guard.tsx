"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // Dakika 15 bila shughuli yoyote

export function SessionGuard({ logoutAction }: { logoutAction: () => Promise<void> }) {
  const router = useRouter();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const triggerLogout = async () => {
      try {
        await logoutAction();
      } finally {
        router.replace("/login?session=expired");
      }
    };

    const resetTimer = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(triggerLogout, IDLE_TIMEOUT_MS);
    };

    // Futa session cookie mara tu tab inapofungwa
    const handlePageHide = (event: PageTransitionEvent) => {
      if (!event.persisted) {
        navigator.sendBeacon("/api/auth/logout");
      }
    };

    const events = ["mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((event) => window.addEventListener(event, resetTimer, { passive: true }));
    window.addEventListener("pagehide", handlePageHide);
    resetTimer();

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((event) => window.removeEventListener(event, resetTimer));
      window.removeEventListener("pagehide", handlePageHide);
    };
  }, [logoutAction, router]);

  return null;
}