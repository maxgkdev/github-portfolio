import { useEffect, useRef, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { ARCHITECTURE_LAYERS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { useSmoothScroll } from "@/components/SmoothScroll";
import { cn } from "@/lib/utils";

const ACCENT_HEX: Record<string, string> = {
  sky: "#38bdf8",
  amber: "#f97316",
  orange: "#fb923c",
  emerald: "#10b981",
};

const ACCENT_BADGE_DARK: Record<string, string> = {
  sky: "bg-sky-400/10 text-sky-300 border-sky-400/25",
  amber: "bg-orange-400/10 text-orange-300 border-orange-400/25",
  orange: "bg-orange-400/10 text-orange-300 border-orange-400/25",
  emerald: "bg-emerald-400/10 text-emerald-300 border-emerald-400/25",
};

const DIAL_READOUT = [
  { value: "16ms", label: "EDGE" },
  { value: "401", label: "INGRESS" },
  { value: "IAM", label: "COMPUTE" },
  { value: "$0", label: "IDLE" },
];

const DIAL_RADIUS = 56;
const DIAL_CIRCUMFERENCE = 2 * Math.PI * DIAL_RADIUS;

export function PinnedArchitectureStory() {
  const sectionRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const lastStepRef = useRef(0);
  const [activeStep, setActiveStep] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section) return;

      const mm = gsap.matchMedia();

      // Desktop pinned obsidian radial-dial choreography
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const panels = gsap.utils.toArray<HTMLElement>(".story-panel", section);
          const svgLines = gsap.utils.toArray<SVGGeometryElement>(
            ".story-bus-draw",
            section
          );
          const dialArc = section.querySelector<SVGCircleElement>("#story-dial-arc");

          svgLines.forEach((line) => {
            const len =
              typeof line.getTotalLength === "function"
                ? line.getTotalLength()
                : 120;
            gsap.set(line, { strokeDasharray: len, strokeDashoffset: len });
          });

          if (dialArc) {
            gsap.set(dialArc, {
              strokeDasharray: DIAL_CIRCUMFERENCE,
              strokeDashoffset: DIAL_CIRCUMFERENCE * 0.78,
            });
          }

          gsap.set(panels, { opacity: 0, y: 24, pointerEvents: "none" });
          gsap.set(panels[0], { opacity: 1, y: 0, pointerEvents: "auto" });

          const tl = gsap.timeline({
            scrollTrigger: {
              id: "arch-pin",
              trigger: section,
              start: "top top",
              end: "+=250%",
              pin: true,
              scrub: 0.65,
              anticipatePin: 1,
              onUpdate: (self) => {
                const idx = Math.min(3, Math.floor(self.progress * 3.999));
                if (idx !== lastStepRef.current) {
                  lastStepRef.current = idx;
                  setActiveStep(idx);
                }
              },
            },
          });

          triggerRef.current = tl.scrollTrigger ?? null;

          // Scrubbed radial telemetry arc & spine packet
          if (dialArc) {
            tl.to(
              dialArc,
              { strokeDashoffset: 0, ease: "none", duration: 3 },
              0
            );
          }

          tl.fromTo(
            "#story-spine-packet",
            { attr: { cy: 58 } },
            { attr: { cy: 362 }, ease: "none", duration: 3 },
            0
          );

          // Step 0 -> 1
          tl.to(
            panels[0],
            { opacity: 0, y: -20, pointerEvents: "none", duration: 0.35 },
            0.72
          )
            .fromTo(
              panels[1],
              { opacity: 0, y: 24, pointerEvents: "none" },
              { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.4 },
              0.88
            )
            .to(svgLines[0], { strokeDashoffset: 0, duration: 0.5 }, 0.62);

          // Step 1 -> 2
          tl.to(
            panels[1],
            { opacity: 0, y: -20, pointerEvents: "none", duration: 0.35 },
            1.68
          )
            .fromTo(
              panels[2],
              { opacity: 0, y: 24, pointerEvents: "none" },
              { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.4 },
              1.84
            )
            .to(svgLines[1], { strokeDashoffset: 0, duration: 0.5 }, 1.56);

          // Step 2 -> 3
          tl.to(
            panels[2],
            { opacity: 0, y: -20, pointerEvents: "none", duration: 0.35 },
            2.62
          )
            .fromTo(
              panels[3],
              { opacity: 0, y: 24, pointerEvents: "none" },
              { opacity: 1, y: 0, pointerEvents: "auto", duration: 0.4 },
              2.76
            )
            .to(svgLines[2], { strokeDashoffset: 0, duration: 0.5 }, 2.48);

          return () => {
            triggerRef.current = null;
          };
        }
      );

      // Mobile gentle reveal (unpinned)
      mm.add(
        "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
        () => {
          gsap.from(".mobile-story-card", {
            opacity: 0,
            y: 22,
            duration: 0.6,
            stagger: 0.1,
            ease: "power2.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: section,
              start: "top 82%",
              once: true,
            },
          });
        }
      );

      return () => mm.revert();
    },
    { scope: sectionRef }
  );

  const handleStepClick = (idx: number) => {
    lastStepRef.current = idx;
    setActiveStep(idx);
    const st = triggerRef.current;
    if (!st) return;
    const targetProgress =
      idx === 0 ? 0.04 : idx === 1 ? 0.36 : idx === 2 ? 0.68 : 0.98;
    const targetY = st.start + (st.end - st.start) * targetProgress;
    scrollTo(targetY, { offset: 0, duration: 0.95 });
  };

  const dialMeta = DIAL_READOUT[activeStep];

  return (
    <section
      id="architecture"
      ref={sectionRef}
      className="bg-tactile-grain relative overflow-hidden border-b border-white/10 bg-[#09090b] text-zinc-100"
    >
      {/* Subtle obsidian ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/4 h-[460px] w-[460px] rounded-full bg-[radial-gradient(circle,rgba(249,115,22,0.12),transparent_68%)] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.1),transparent_70%)] blur-3xl"
      />

      {/* Desktop Pinned Full-Viewport Obsidian Radial-Dial Stage */}
      <div className="relative z-10 hidden min-h-screen flex-col lg:flex">
        {/* Top architectural cue strip visible in initial hero fold peek */}
        <div className="border-b border-white/10 px-8 py-4 lg:px-10">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 font-mono text-[10.5px] uppercase tracking-[0.14em]">
            <span className="inline-flex items-center gap-2 text-zinc-200">
              <span className="h-1.5 w-1.5 bg-orange-500" aria-hidden="true" />
              <span>00 // Architectural Blueprint · Request Lifecycle</span>
            </span>
            <span className="hidden text-zinc-500 xl:inline">
              01 Edge · 02 Ingress · 03 Compute · 04 Data
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col justify-center px-8 py-12 lg:px-10">
        <div className="mx-auto w-full max-w-7xl">
          {/* Header Row */}
          <div className="mb-8 flex items-end justify-between border-b border-white/10 pb-5">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-white xl:text-4xl">
                How every request traverses the stack.
              </h2>
            </div>

            <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
              {ARCHITECTURE_LAYERS.map((layer, idx) => (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => handleStepClick(idx)}
                  className={cn(
                    "cursor-pointer rounded-[2px] border px-2.5 py-1 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400",
                    activeStep === idx
                      ? "border-white bg-white font-semibold text-zinc-950"
                      : "border-white/15 bg-white/[0.04] text-zinc-400 hover:border-white/35 hover:text-white"
                  )}
                >
                  {layer.index}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-10">
            {/* Left: Minimal Radial Telemetry Dial + Cross-Fading Narrative */}
            <div className="col-span-5 flex flex-col gap-7">
              <div className="flex items-center gap-6">
                <svg
                  viewBox="0 0 144 144"
                  className="h-32 w-32 shrink-0"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="dial-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="55%" stopColor="#f97316" />
                      <stop offset="100%" stopColor="#10b981" />
                    </linearGradient>
                  </defs>

                  {/* Delicate outer track */}
                  <circle
                    cx="72"
                    cy="72"
                    r={DIAL_RADIUS}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="2"
                  />

                  {/* Scrubbed progress arc */}
                  <circle
                    id="story-dial-arc"
                    cx="72"
                    cy="72"
                    r={DIAL_RADIUS}
                    fill="none"
                    stroke="url(#dial-grad)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    transform="rotate(-90 72 72)"
                    style={
                      prefersReducedMotion
                        ? {
                            strokeDasharray: DIAL_CIRCUMFERENCE,
                            strokeDashoffset:
                              DIAL_CIRCUMFERENCE * (1 - (activeStep + 1) / 4),
                          }
                        : undefined
                    }
                  />

                  {/* 4 cardinal step marker ticks */}
                  {[0, 90, 180, 270].map((deg, idx) => {
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const mx = 72 + Math.cos(rad) * (DIAL_RADIUS + 11);
                    const my = 72 + Math.sin(rad) * (DIAL_RADIUS + 11);
                    return (
                      <circle
                        key={deg}
                        cx={mx}
                        cy={my}
                        r={activeStep === idx ? 3.2 : 1.8}
                        fill={
                          activeStep === idx
                            ? "#f97316"
                            : idx < activeStep
                              ? "rgba(255,255,255,0.65)"
                              : "rgba(255,255,255,0.2)"
                        }
                      />
                    );
                  })}

                  {/* Centered live telemetry readout */}
                  <text
                    x="72"
                    y="69"
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="24"
                    fontWeight="600"
                    fontFamily="Geist, sans-serif"
                  >
                    {dialMeta.value}
                  </text>
                  <text
                    x="72"
                    y="87"
                    textAnchor="middle"
                    fill="#a1a1aa"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                    letterSpacing="1.4"
                  >
                    {dialMeta.label}
                  </text>
                </svg>

                <div className="space-y-1.5 font-mono text-[11px] uppercase tracking-[0.14em]">
                  <div className="text-zinc-500">Execution Stage</div>
                  <div className="text-2xl font-semibold tabular-nums text-white">
                    0{activeStep + 1}
                    <span className="text-zinc-600"> / 04</span>
                  </div>
                  <div className="text-orange-400">
                    {ARCHITECTURE_LAYERS[activeStep].shortLabel}
                  </div>
                </div>
              </div>

              {/* Cross-fading Layer Narrative */}
              <div className="relative min-h-[260px]">
                {ARCHITECTURE_LAYERS.map((layer, idx) => (
                  <article
                    key={layer.id}
                    aria-hidden={prefersReducedMotion && activeStep !== idx}
                    className={cn(
                      "story-panel absolute inset-0 flex flex-col justify-start",
                      prefersReducedMotion &&
                        (activeStep === idx
                          ? "opacity-100 pointer-events-auto"
                          : "opacity-0 pointer-events-none")
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          "rounded-[2px] border px-2.5 py-0.5 font-mono text-[10px] font-semibold",
                          ACCENT_BADGE_DARK[layer.accent]
                        )}
                      >
                        {layer.metric}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {layer.subtitle}
                      </span>
                    </div>

                    <h3 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] text-white">
                      {layer.title}
                    </h3>

                    <p className="mt-4 text-[15px] leading-relaxed text-zinc-400">
                      {layer.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-1.5">
                      {layer.services.map((svc) => (
                        <span
                          key={svc}
                          className="rounded-[2px] border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-200"
                        >
                          {svc}
                        </span>
                      ))}
                    </div>

                    <div className="mt-5 flex items-start gap-2 rounded-[4px] border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-xs text-zinc-300">
                      <ShieldCheck
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>{layer.guarantee}</span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Right: Dark Frosted-Glass System Execution Spine */}
            <div className="col-span-7">
              <div className="relative overflow-hidden rounded-[4px] border border-white/10 bg-white/[0.025] p-6 backdrop-blur-sm">
                <div className="mb-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  <span>System Execution Spine</span>
                  <span className="text-zinc-200">
                    Active: {ARCHITECTURE_LAYERS[activeStep].index} ·{" "}
                    {ARCHITECTURE_LAYERS[activeStep].shortLabel}
                  </span>
                </div>

                <svg
                  viewBox="0 0 640 420"
                  className="h-auto w-full"
                  fill="none"
                  role="group"
                  aria-label="4-layer AWS serverless request execution diagram"
                >
                  <defs>
                    <pattern
                      id="bp-dots-dark"
                      width="24"
                      height="24"
                      patternUnits="userSpaceOnUse"
                    >
                      <circle cx="2" cy="2" r="1" fill="rgba(255,255,255,0.08)" />
                    </pattern>
                  </defs>
                  <rect width="640" height="420" rx="12" fill="url(#bp-dots-dark)" />

                  {/* Static dashed spine */}
                  <line
                    x1="88"
                    y1="58"
                    x2="88"
                    y2="362"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="2"
                    strokeDasharray="4 6"
                  />

                  {/* Scroll-drawn luminous circuit connectors */}
                  <path
                    className="story-bus-draw"
                    d="M 88 58 L 88 158"
                    stroke="#38bdf8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={
                      prefersReducedMotion
                        ? { opacity: activeStep >= 1 ? 1 : 0 }
                        : undefined
                    }
                  />
                  <path
                    className="story-bus-draw"
                    d="M 88 158 L 88 260"
                    stroke="#f97316"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={
                      prefersReducedMotion
                        ? { opacity: activeStep >= 2 ? 1 : 0 }
                        : undefined
                    }
                  />
                  <path
                    className="story-bus-draw"
                    d="M 88 260 L 88 362"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    style={
                      prefersReducedMotion
                        ? { opacity: activeStep >= 3 ? 1 : 0 }
                        : undefined
                    }
                  />

                  {/* 4 Dark Blueprint Tier Plates */}
                  {ARCHITECTURE_LAYERS.map((layer, idx) => {
                    const y = 26 + idx * 102;
                    const cy = y + 32;
                    const isActive = activeStep === idx;
                    const isPassed = idx < activeStep;
                    const strokeColor = ACCENT_HEX[layer.accent];

                    return (
                      <g
                        key={layer.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isActive}
                        aria-label={`Stage ${layer.index}: ${layer.title}`}
                        className="cursor-pointer transition-opacity duration-300 focus:outline-none focus-visible:[&>rect:first-of-type]:stroke-orange-400 focus-visible:[&>rect:first-of-type]:stroke-[2.5]"
                        opacity={isActive ? 1 : isPassed ? 0.78 : 0.42}
                        onClick={() => handleStepClick(idx)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleStepClick(idx);
                          }
                        }}
                      >
                        <circle
                          cx="88"
                          cy={cy}
                          r={isActive ? 11 : 7}
                          fill={isActive || isPassed ? strokeColor : "#09090b"}
                          stroke={strokeColor}
                          strokeWidth="2"
                        />
                        {isActive ? (
                          <circle
                            cx="88"
                            cy={cy}
                            r="18"
                            stroke={strokeColor}
                            strokeWidth="1.2"
                            strokeOpacity="0.45"
                          />
                        ) : null}

                        <line
                          x1="99"
                          y1={cy}
                          x2="132"
                          y2={cy}
                          stroke={
                            isActive || isPassed
                              ? strokeColor
                              : "rgba(255,255,255,0.16)"
                          }
                          strokeWidth="1.5"
                        />

                        <rect
                          x="132"
                          y={y}
                          width="478"
                          height="66"
                          rx="10"
                          fill={isActive ? "#131317" : "#0e0e12"}
                          stroke={
                            isActive ? strokeColor : "rgba(255,255,255,0.1)"
                          }
                          strokeWidth={isActive ? 1.6 : 1}
                        />

                        {isActive ? (
                          <rect
                            x="132"
                            y={y + 12}
                            width="3.5"
                            height="42"
                            rx="2"
                            fill={strokeColor}
                          />
                        ) : null}

                        <text
                          x="152"
                          y={y + 26}
                          fontSize="10"
                          fontFamily="JetBrains Mono, monospace"
                          fill={strokeColor}
                          fontWeight="600"
                        >
                          {layer.index} // {layer.shortLabel.toUpperCase()}
                        </text>
                        <text
                          x="152"
                          y={y + 47}
                          fontSize="15"
                          fontFamily="Geist, sans-serif"
                          fontWeight="600"
                          fill="#f4f4f5"
                        >
                          {layer.title}
                        </text>

                        <rect
                          x="466"
                          y={y + 19}
                          width="126"
                          height="28"
                          rx="6"
                          fill={strokeColor}
                          fillOpacity={isActive ? 0.16 : 0.08}
                        />
                        <text
                          x="529"
                          y={y + 37}
                          textAnchor="middle"
                          fontSize="10.5"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="600"
                          fill={strokeColor}
                        >
                          {layer.metric}
                        </text>
                      </g>
                    );
                  })}

                  {/* Traveling luminous spine packet */}
                  <circle
                    id="story-spine-packet"
                    cx="88"
                    cy={prefersReducedMotion ? 58 + activeStep * 102 : 58}
                    r="5.5"
                    fill="#f97316"
                    stroke="#09090b"
                    strokeWidth="2"
                  />
                </svg>

                <div className="mt-4 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500">
                  <span>Keep scrolling to trace full lifecycle</span>
                  <span className="tabular-nums text-zinc-200">
                    0{activeStep + 1} / 04
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
      </div>

      {/* Mobile & Tablet Clean Unpinned Obsidian Stack */}
      <div className="relative z-10 px-5 py-16 sm:px-8 lg:hidden">
        <div className="mx-auto max-w-2xl">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-orange-400">
            00 // Architectural Blueprint
          </p>
          <h2 className="font-display mt-2 text-3xl font-semibold tracking-[-0.03em] text-white">
            How every request traverses the stack.
          </h2>

          <div className="mt-8 space-y-4">
            {ARCHITECTURE_LAYERS.map((layer) => (
              <article
                key={layer.id}
                className="mobile-story-card rounded-[4px] border border-white/10 bg-white/[0.035] p-5 backdrop-blur-xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[11px] font-semibold text-orange-400">
                    {layer.index} // {layer.shortLabel}
                  </span>
                  <span
                    className={cn(
                      "rounded-[2px] border px-2 py-0.5 font-mono text-[10px] font-semibold",
                      ACCENT_BADGE_DARK[layer.accent]
                    )}
                  >
                    {layer.metric}
                  </span>
                </div>

                <h3 className="font-display mt-2.5 text-xl font-semibold tracking-tight text-white">
                  {layer.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {layer.description}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {layer.services.map((svc) => (
                    <span
                      key={svc}
                      className="rounded-[2px] border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-medium text-zinc-200"
                    >
                      {svc}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
