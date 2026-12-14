"use client";

import { Loader2 } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/locale-provider";
import { messages } from "@/lib/i18n";

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams.toString()}`;
  const firstRoute = useRef(true);
  const [phase, setPhase] = useState<"idle" | "run" | "done">("idle");
  const [width, setWidth] = useState(0);
  const locale = useLocale();

  useEffect(() => {
    const start = () => {
      setPhase("run");
      setWidth(16);
    };

    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      start();
    };

    const onSubmit = (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || event.defaultPrevented || form.target === "_blank") return;
      start();
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  useEffect(() => {
    if (firstRoute.current) {
      firstRoute.current = false;
      return;
    }
    setWidth(100);
    setPhase((current) => (current === "run" ? "done" : current));
  }, [routeKey]);

  useEffect(() => {
    if (phase !== "run") return;
    const timer = window.setTimeout(() => {
      setWidth((current) => (current >= 90 ? current : current + Math.max(3, (92 - current) * 0.18)));
    }, 180);
    return () => window.clearTimeout(timer);
  }, [phase, width]);

  useEffect(() => {
    if (phase !== "run") return;
    const timer = window.setTimeout(() => setPhase("done"), 12000);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "done") return;
    const timer = window.setTimeout(() => {
      setPhase("idle");
      setWidth(0);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const visible = phase !== "idle";

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-0 z-[80] print:hidden ${visible ? "opacity-100" : "opacity-0"}`}
      aria-hidden={!visible}
    >
      <div className="h-1 bg-[#10231f]/10">
        <div
          className="h-full bg-[#0f6e56] shadow-[0_0_8px_#0f6e56] transition-[width] duration-200 ease-out"
          style={{ width: `${width}%` }}
        />
      </div>
      {phase === "run" ? (
        <div
          className="absolute top-3 right-3 flex items-center gap-2 rounded-full bg-[#10231f] px-3 py-1.5 text-xs font-semibold text-[#f4f1ea] shadow-lg"
          role="status"
        >
          <Loader2 className="size-3.5 animate-spin text-[#e8a317]" />
          {messages(locale).loading}
        </div>
      ) : null}
    </div>
  );
}
