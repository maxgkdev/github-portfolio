import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

interface SmoothScrollContextValue {
  scrollTo: (
    target: string | HTMLElement | number,
    options?: { offset?: number; duration?: number; immediate?: boolean }
  ) => void;
  stop: () => void;
  start: () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  stop: () => {},
  start: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const activeBypassCleanupRef = useRef<(() => void) | null>(null);

  const performScrollTo = useCallback(
    (
      target: string | HTMLElement | number,
      options?: { offset?: number; duration?: number; immediate?: boolean }
    ) => {
      // Cancel any in-flight pin-bypass jump cleanly before starting a new one
      if (activeBypassCleanupRef.current) {
        activeBypassCleanupRef.current();
        activeBypassCleanupRef.current = null;
      }

      const lenis = lenisRef.current;
      const isHash = typeof target === "string" && target.startsWith("#");
      const offset = isHash && target === "#hero" ? 0 : (options?.offset ?? -56);
      const duration = options?.duration ?? 0.85;

      if (!lenis) {
        if (typeof target === "number") {
          window.scrollTo({ top: Math.max(0, target + offset), behavior: "auto" });
        } else {
          const el =
            typeof target === "string"
              ? (document.querySelector(target) as HTMLElement | null)
              : target;
          if (el) {
            const top =
              isHash && target === "#hero"
                ? 0
                : el.getBoundingClientRect().top + window.scrollY + offset;
            window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
          }
        }
        return;
      }

      // Clicking #architecture itself keeps the pin active and lands cleanly at Stage 01
      if (isHash && target === "#architecture") {
        const archST = ScrollTrigger.getById("arch-pin");
        if (archST) {
          lenis.scrollTo(archST.start, { duration: options?.duration ?? 0.9 });
          return;
        }
      }

      // For any other #hash jump, temporarily collapse #architecture's pin-spacer so
      // clicking Stack/Overview/etc. glides straight past it without pausing on Stages 01–04.
      if (isHash && !options?.immediate) {
        const destEl = document.querySelector(target) as HTMLElement | null;
        if (!destEl) return;

        const archST = ScrollTrigger.getById("arch-pin");
        if (archST) {
          const curY = window.scrollY;
          const archStart = archST.start;
          const archEnd = archST.end;
          const collapseAbove =
            curY > archStart ? Math.min(curY, archEnd) - archStart : 0;

          archST.disable(true);
          if (collapseAbove > 0) {
            lenis.scrollTo(Math.max(0, curY - collapseAbove), {
              immediate: true,
            });
          }

          const destTop =
            target === "#hero"
              ? 0
              : Math.max(0, destEl.getBoundingClientRect().top + window.scrollY + offset);

          let restored = false;
          let safetyTimer: number | null = null;

          const removeListeners = () => {
            window.removeEventListener("wheel", onUserInterrupt);
            window.removeEventListener("touchstart", onUserInterrupt);
            window.removeEventListener("keydown", onKeyInterrupt);
            if (safetyTimer !== null) {
              window.clearTimeout(safetyTimer);
              safetyTimer = null;
            }
          };

          const restore = (completedNaturally: boolean) => {
            if (restored) return;
            restored = true;
            removeListeners();
            activeBypassCleanupRef.current = null;

            // Keep visual pixels anchored if the user grabbed scroll mid-flight
            let anchorEl: HTMLElement | null = null;
            let anchorTopBefore = 0;
            if (!completedNaturally) {
              const sections = Array.from(
                document.querySelectorAll<HTMLElement>("main section, main footer")
              );
              anchorEl =
                sections.find((s) => s.getBoundingClientRect().bottom > 80) ?? null;
              anchorTopBefore = anchorEl ? anchorEl.getBoundingClientRect().top : 0;
            }

            archST.enable(false);
            ScrollTrigger.refresh();
            lenis.resize();

            if (completedNaturally) {
              const finalTop =
                target === "#hero"
                  ? 0
                  : Math.max(
                      0,
                      destEl.getBoundingClientRect().top + window.scrollY + offset
                    );
              window.scrollTo({ top: finalTop, behavior: "auto" });
              lenis.scrollTo(finalTop, { immediate: true, force: true });
            } else if (anchorEl) {
              const drift = anchorEl.getBoundingClientRect().top - anchorTopBefore;
              if (Math.abs(drift) > 0.5) {
                const nextY = Math.max(0, window.scrollY + drift);
                window.scrollTo({ top: nextY, behavior: "auto" });
                lenis.scrollTo(nextY, { immediate: true, force: true });
              }
            }

            ScrollTrigger.update();
          };

          const onUserInterrupt = () => restore(false);
          const onKeyInterrupt = (e: KeyboardEvent) => {
            if (
              e.key === "ArrowDown" ||
              e.key === "ArrowUp" ||
              e.key === "PageDown" ||
              e.key === "PageUp" ||
              e.key === " " ||
              e.key === "Home" ||
              e.key === "End"
            ) {
              restore(false);
            }
          };

          window.addEventListener("wheel", onUserInterrupt, { passive: true, once: true });
          window.addEventListener("touchstart", onUserInterrupt, { passive: true, once: true });
          window.addEventListener("keydown", onKeyInterrupt, { passive: true });

          safetyTimer = window.setTimeout(
            () => restore(true),
            Math.round(duration * 1000) + 320
          );
          activeBypassCleanupRef.current = () => restore(false);

          lenis.scrollTo(destTop, {
            duration,
            easing: (t) => 1 - Math.pow(1 - t, 3),
            onComplete: () => restore(true),
          });
          return;
        }

        const destTop =
          target === "#hero"
            ? 0
            : Math.max(0, destEl.getBoundingClientRect().top + window.scrollY + offset);
        lenis.scrollTo(destTop, { duration });
        return;
      }

      lenis.scrollTo(target, {
        offset,
        duration,
        immediate: options?.immediate ?? false,
      });
    },
    []
  );

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });

    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(500, 33);

    const handleAnchorClick = (event: MouseEvent) => {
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
      const targetEl = event.target as HTMLElement | null;
      const anchor = targetEl?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || href === "#" || href === "#main-content") return;
      if (!document.querySelector(href)) return;

      event.preventDefault();
      performScrollTo(href);
    };

    document.addEventListener("click", handleAnchorClick);

    return () => {
      if (activeBypassCleanupRef.current) {
        activeBypassCleanupRef.current();
        activeBypassCleanupRef.current = null;
      }
      document.removeEventListener("click", handleAnchorClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [performScrollTo]);

  const stop = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const value = useMemo(
    () => ({ scrollTo: performScrollTo, stop, start }),
    [performScrollTo, stop, start]
  );

  return (
    <SmoothScrollContext.Provider value={value}>
      {children}
    </SmoothScrollContext.Provider>
  );
}
