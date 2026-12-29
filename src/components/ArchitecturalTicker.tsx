import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TICKER_ITEMS = [
  "AWS EU-SOUTH-2",
  "TERRAFORM HCL",
  "ZERO CLIENT SECRETS",
  "SERVERLESS COMPUTE",
  "ORIGIN ACCESS CONTROL",
  "COGNITO JWT",
  "NODE.JS & C++",
  "PAY-PER-REQUEST DYNAMODB",
] as const;

const BASE_SPEED_PX_PER_SEC = 42;

interface TickerGroupProps {
  ariaHidden?: boolean;
  hoveredLabel: string | null;
  onActivate: (label: string) => void;
  onDeactivate: () => void;
}

function TickerGroup({
  ariaHidden,
  hoveredLabel,
  onActivate,
  onDeactivate,
}: TickerGroupProps) {
  return (
    <div
      aria-hidden={ariaHidden}
      className="flex shrink-0 items-center gap-6 pr-6"
    >
      {TICKER_ITEMS.map((label) => {
        const isActive = hoveredLabel === label;
        const isDimmed = hoveredLabel !== null && !isActive;

        return (
          <div key={label} className="flex shrink-0 items-center gap-6">
            <span
              onPointerEnter={() => onActivate(label)}
              onPointerLeave={onDeactivate}
              className={cn(
                "relative inline-flex h-8 shrink-0 select-none items-center whitespace-nowrap rounded-[2px] px-2.5 font-mono text-[10.5px] uppercase tracking-[0.16em] transition-[opacity,background-color] duration-200",
                isActive
                  ? "bg-cloud-amber/[0.08] opacity-100"
                  : isDimmed
                    ? "opacity-35"
                    : "opacity-100"
              )}
            >
              {/* Architectural framing brackets */}
              <span
                aria-hidden="true"
                className={cn(
                  "mr-1.5 text-cloud-amber transition-[opacity,transform] duration-200 ease-out",
                  isActive
                    ? "translate-x-0 opacity-100"
                    : "-translate-x-1 opacity-0"
                )}
              >
                [
              </span>

              {/* Dual-layer vertical slot-roll reveal (no font scaling -> crisp text) */}
              <span className="relative inline-block overflow-hidden py-0.5 leading-none">
                <span
                  className={cn(
                    "block text-muted-foreground transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isActive ? "-translate-y-full" : "translate-y-0"
                  )}
                >
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-x-0 top-0.5 block text-foreground transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    isActive ? "translate-y-0" : "translate-y-full"
                  )}
                >
                  {label}
                </span>
              </span>

              <span
                aria-hidden="true"
                className={cn(
                  "ml-1.5 text-cloud-amber transition-[opacity,transform] duration-200 ease-out",
                  isActive
                    ? "translate-x-0 opacity-100"
                    : "translate-x-1 opacity-0"
                )}
              >
                ]
              </span>

              {/* Bottom signal-orange hairline bar */}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-x-1 bottom-0 h-[1.5px] origin-left bg-cloud-amber transition-transform duration-250 ease-out",
                  isActive ? "scale-x-100" : "scale-x-0"
                )}
              />
            </span>

            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-1 shrink-0 bg-cloud-amber transition-[opacity,transform] duration-250 ease-out",
                isActive
                  ? "rotate-45 opacity-100"
                  : isDimmed
                    ? "opacity-35"
                    : "rotate-0 opacity-100"
              )}
            />
          </div>
        );
      })}
    </div>
  );
}

export function ArchitecturalTicker() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);
  const pausedRef = useRef(false);
  const offsetRef = useRef(0);
  const speedRef = useRef(BASE_SPEED_PX_PER_SEC);

  const handleContainerEnter = () => {
    pausedRef.current = true;
  };

  const handleContainerLeave = () => {
    pausedRef.current = false;
    setHoveredLabel(null);
  };

  const handleWordActivate = (label: string) => {
    pausedRef.current = true;
    setHoveredLabel(label);
  };

  const handleWordDeactivate = () => {
    setHoveredLabel(null);
  };

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    if (!wrap || !track) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) {
      speedRef.current = 0;
      track.style.transform = "translateX(0px)";
      return;
    }

    let rafId: number | null = null;
    let lastTime = performance.now();
    let inView = true;

    const step = (now: number) => {
      if (!inView) {
        rafId = null;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const targetSpeed = pausedRef.current ? 0 : BASE_SPEED_PX_PER_SEC;
      // Smooth inertia brake when hovering, gentle acceleration when leaving
      const lerpRate = pausedRef.current ? 9.5 : 5.5;
      speedRef.current +=
        (targetSpeed - speedRef.current) * Math.min(1, dt * lerpRate);

      if (pausedRef.current && speedRef.current < 0.5) {
        // Snap to exact integer pixel coordinate so stopped monospace text is razor-sharp
        speedRef.current = 0;
        offsetRef.current = Math.round(offsetRef.current);
        track.style.transform = `translateX(${-offsetRef.current}px)`;
      } else {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          offsetRef.current =
            (offsetRef.current + speedRef.current * dt) % halfWidth;
        }
        track.style.transform = `translateX(${-offsetRef.current}px)`;
      }

      rafId = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (rafId === null && inView) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      }
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        if (inView) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 }
    );
    io.observe(wrap);

    startLoop();

    return () => {
      stopLoop();
      io.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      role="region"
      aria-label="Core architecture highlights"
      onMouseEnter={handleContainerEnter}
      onMouseLeave={handleContainerLeave}
      className="flex h-12 w-full items-center overflow-hidden border-t border-border/80 bg-background [mask-image:linear-gradient(to_right,transparent,black_5%,black_95%,transparent)]"
    >
      <div
        ref={trackRef}
        className="flex w-max items-center"
        style={{ transform: "translateX(0px)" }}
      >
        <TickerGroup
          hoveredLabel={hoveredLabel}
          onActivate={handleWordActivate}
          onDeactivate={handleWordDeactivate}
        />
        <TickerGroup
          ariaHidden
          hoveredLabel={hoveredLabel}
          onActivate={handleWordActivate}
          onDeactivate={handleWordDeactivate}
        />
      </div>
    </div>
  );
}
