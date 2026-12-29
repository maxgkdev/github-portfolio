import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useSmoothScroll } from "@/components/SmoothScroll";

interface PreloaderProps {
  active: boolean;
  onRevealStart: () => void;
  onComplete: () => void;
}

const BOOT_PHASES = [
  "RESOLVING EDGE",
  "VERIFYING IAM",
  "CONNECTING EDGE NETWORK",
] as const;

export function Preloader({
  active,
  onRevealStart,
  onComplete,
}: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const emblemRef = useRef<SVGSVGElement>(null);
  const edgeLineRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const revealedRef = useRef(false);
  const completedRef = useRef(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const { stop, start } = useSmoothScroll();

  const onRevealStartRef = useRef(onRevealStart);
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onRevealStartRef.current = onRevealStart;
    onCompleteRef.current = onComplete;
  }, [onRevealStart, onComplete]);

  const triggerReveal = () => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    start();
    onRevealStartRef.current();
  };

  const triggerComplete = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    start();
    onRevealStartRef.current();
    onCompleteRef.current();
    requestAnimationFrame(() => ScrollTrigger.refresh());
  };

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) {
      triggerComplete();
      return;
    }

    stop();
    const safety = window.setTimeout(() => {
      triggerComplete();
    }, 3800);

    return () => {
      window.clearTimeout(safety);
      start();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useGSAP(
    () => {
      if (!active || !rootRef.current) return;
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReducedMotion) return;

      revealedRef.current = false;
      completedRef.current = false;
      setPhaseIdx(0);

      const drawPaths = gsap.utils.toArray<SVGGeometryElement>(
        ".preloader-draw",
        rootRef.current
      );
      drawPaths.forEach((path) => {
        const len =
          typeof path.getTotalLength === "function"
            ? path.getTotalLength()
            : 180;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
        });
      });

      gsap.set(".preloader-node", { scale: 0, transformOrigin: "center" });
      gsap.set(rootRef.current, { clipPath: "inset(0% 0% 0% 0%)" });

      const progress = { val: 0 };
      const tl = gsap.timeline({
        onComplete: () => {
          triggerComplete();
        },
      });

      tl.to(
        drawPaths,
        {
          strokeDashoffset: 0,
          duration: 1.05,
          stagger: 0.065,
          ease: "power3.out",
        },
        0.08
      )
        .to(
          ".preloader-node",
          {
            scale: 1,
            duration: 0.42,
            stagger: 0.055,
            ease: "back.out(2.2)",
          },
          0.32
        )
        .to(
          progress,
          {
            val: 100,
            duration: 1.15,
            ease: "power2.inOut",
            onUpdate: () => {
              const v = Math.round(progress.val);
              if (counterRef.current) {
                counterRef.current.textContent = String(v).padStart(3, "0");
              }
              if (v >= 72) setPhaseIdx(2);
              else if (v >= 36) setPhaseIdx(1);
            },
          },
          0.1
        )
        .to(
          ".preloader-meta",
          {
            opacity: 0,
            y: -10,
            duration: 0.28,
            ease: "power2.in",
          },
          1.32
        )
        .to(
          emblemRef.current,
          {
            scale: 3.1,
            opacity: 0,
            duration: 0.72,
            ease: "expo.inOut",
          },
          1.34
        )
        .call(
          () => {
            triggerReveal();
          },
          [],
          1.6
        )
        .fromTo(
          edgeLineRef.current,
          { scaleX: 0, opacity: 1 },
          { scaleX: 1, duration: 0.5, ease: "power3.out" },
          1.32
        )
        .to(
          rootRef.current,
          {
            clipPath: "inset(0% 0% 100% 0%)",
            duration: 0.78,
            ease: "expo.inOut",
          },
          1.38
        );
    },
    { scope: rootRef, dependencies: [active] }
  );

  const handleSkip = () => {
    triggerComplete();
  };

  if (!active) return null;

  return (
    <div
      ref={rootRef}
      role="status"
      aria-live="polite"
      aria-label="Initializing portfolio"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-background text-foreground will-change-[clip-path]"
    >
      {/* Subtle architectural guide backdrop */}
      <div
        aria-hidden="true"
        className="bg-architect-grid pointer-events-none absolute inset-0 opacity-55 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_25%,transparent_85%)]"
      />

      {/* Top header coordinates & Skip control */}
      <div className="preloader-meta absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground sm:px-10 sm:py-5">
        <span className="pointer-events-none">MGK // Cloud Architecture</span>
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="pointer-events-none hidden sm:inline">eu-south-2 · Madrid</span>
          <button
            type="button"
            onClick={handleSkip}
            className="cursor-pointer rounded-[2px] border border-border bg-background/85 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground backdrop-blur-sm transition-colors hover:border-foreground/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Skip
          </button>
        </div>
      </div>

      {/* Center original hexagonal 4-plane Cloud Infrastructure mark */}
      <div className="relative flex flex-col items-center gap-7">
        <svg
          ref={emblemRef}
          viewBox="0 0 120 120"
          className="h-28 w-28 will-change-transform sm:h-32 sm:w-32"
          fill="none"
          aria-hidden="true"
        >
          {/* Outer isometric hexagon frame */}
          <polygon
            className="preloader-draw"
            points="60,8 106,34 106,86 60,112 14,86 14,34"
            stroke="currentColor"
            strokeWidth="1.25"
            strokeOpacity="0.28"
          />

          {/* 4 stacked cloud planes */}
          <polygon
            className="preloader-draw"
            points="60,24 90,41 60,58 30,41"
            stroke="#0284c7"
            strokeWidth="1.5"
            fill="rgba(2,132,199,0.06)"
          />
          <polygon
            className="preloader-draw"
            points="60,38 90,55 60,72 30,55"
            stroke="#ea580c"
            strokeWidth="1.5"
            fill="rgba(234,88,12,0.05)"
          />
          <polygon
            className="preloader-draw"
            points="60,52 90,69 60,86 30,69"
            stroke="#f97316"
            strokeWidth="1.5"
            fill="rgba(249,115,22,0.04)"
          />
          <polygon
            className="preloader-draw"
            points="60,66 90,83 60,100 30,83"
            stroke="#059669"
            strokeWidth="1.5"
            fill="rgba(5,150,105,0.06)"
          />

          {/* Central spine bus */}
          <line
            className="preloader-draw"
            x1="60"
            y1="24"
            x2="60"
            y2="100"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeOpacity="0.45"
          />

          {/* Corner vertex telemetry dots */}
          <circle className="preloader-node" cx="60" cy="8" r="2.6" fill="#ea580c" />
          <circle className="preloader-node" cx="106" cy="34" r="2.2" fill="#0284c7" />
          <circle className="preloader-node" cx="106" cy="86" r="2.2" fill="#059669" />
          <circle className="preloader-node" cx="60" cy="112" r="2.6" fill="#059669" />
          <circle className="preloader-node" cx="14" cy="86" r="2.2" fill="#f97316" />
          <circle className="preloader-node" cx="14" cy="34" r="2.2" fill="#0284c7" />
        </svg>

        {/* Precision tabular counter & phase indicator */}
        <div className="preloader-meta flex flex-col items-center gap-2 text-center">
          <div className="flex items-baseline gap-1 font-mono tabular-nums">
            <span
              ref={counterRef}
              className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl"
            >
              000
            </span>
            <span className="text-xs font-medium text-cloud-amber">%</span>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
            <span
              className="h-1.5 w-1.5 rounded-full bg-cloud-amber"
              aria-hidden="true"
            />
            <span>{BOOT_PHASES[phaseIdx]}</span>
          </div>
        </div>
      </div>

      {/* Signal-orange shutter leading edge */}
      <div
        ref={edgeLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-sky-500 via-cloud-amber to-emerald-500 opacity-0 will-change-transform"
      />
    </div>
  );
}
