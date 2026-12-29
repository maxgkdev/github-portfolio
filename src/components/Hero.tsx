import { lazy, Suspense, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Globe2, Mail } from "lucide-react";
import { GridBeamBackground } from "@/components/GridBeamBackground";
import { Magnetic } from "@/components/Magnetic";
import { PROFILE } from "@/data/portfolio";
import { EDGE_ORIGIN, EDGE_POPS } from "@/lib/worldGeo";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const HeroGlobeScene = lazy(() =>
  import("@/components/HeroGlobeScene").then((m) => ({
    default: m.HeroGlobeScene,
  }))
);

function GlobeFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center p-6" aria-hidden="true">
      <svg viewBox="0 0 320 320" className="h-64 w-64 text-foreground/45" fill="none">
        <circle cx="160" cy="160" r="118" stroke="currentColor" strokeOpacity="0.2" strokeWidth="1.5" />
        <ellipse cx="160" cy="160" rx="118" ry="44" stroke="currentColor" strokeOpacity="0.14" />
        <ellipse cx="160" cy="160" rx="52" ry="118" stroke="currentColor" strokeOpacity="0.14" />
        <path d="M 86 124 Q 130 92 172 122" stroke="#ea580c" strokeWidth="1.8" strokeDasharray="4 4" className="flow-path" />
        <path d="M 172 122 Q 214 96 244 134" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 4" className="flow-path" />
        <circle cx="172" cy="122" r="5" fill="#ea580c" />
      </svg>
    </div>
  );
}

interface HeroProps {
  introReady: boolean;
}

const SPEC_ITEMS = [
  { label: "Region", value: "AWS eu-south-2" },
  { label: "Provisioning", value: "100% Terraform HCL" },
  { label: "Secrets", value: "Zero client keys" },
];

const FEATURED_POPS = EDGE_POPS.filter((p) => p.featured);

export function Hero({ introReady }: HeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef(0);
  const hasPlayedIntroRef = useRef(false);
  const [focusedPopId, setFocusedPopId] = useState<string | null>(null);

  const focusedPop = focusedPopId
    ? EDGE_POPS.find((p) => p.id === focusedPopId) ?? null
    : null;

  // Scroll-scrubbed gentle camera pullback driving the 3D globe
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.create({
          trigger: heroRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => {
            scrollProgressRef.current = self.progress;
          },
        });
      });

      return () => {
        ScrollTrigger.getAll().forEach((st) => {
          if (st.trigger === heroRef.current) st.kill();
        });
      };
    },
    { scope: heroRef }
  );

  // Staggered masked entrance synchronized with Preloader curtain lift
  useGSAP(
    () => {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReducedMotion) return;

      if (!introReady) {
        hasPlayedIntroRef.current = false;
        gsap.set(".hero-mask-line", { yPercent: 110, opacity: 0 });
        gsap.set(".hero-fade", { y: 16, opacity: 0 });
        gsap.set(".hero-stage", { scale: 0.96, opacity: 0 });
        return;
      }

      if (hasPlayedIntroRef.current) return;
      hasPlayedIntroRef.current = true;

      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.to(".hero-mask-line", {
        yPercent: 0,
        opacity: 1,
        duration: 0.85,
        stagger: 0.08,
        clearProps: "transform",
      })
        .to(
          ".hero-fade",
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.07,
            ease: "power3.out",
            clearProps: "transform",
          },
          0.18
        )
        .to(
          ".hero-stage",
          {
            scale: 1,
            opacity: 1,
            duration: 0.95,
            ease: "power3.out",
            clearProps: "transform",
          },
          0.08
        );
    },
    { scope: heroRef, dependencies: [introReady] }
  );

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative overflow-hidden border-b border-border/80 bg-background text-foreground"
    >
      {/* Subtle masked architectural grid & theme-aware beams */}
      <div
        aria-hidden="true"
        className="bg-architect-grid pointer-events-none absolute inset-0 opacity-50 [mask-image:radial-gradient(ellipse_78%_72%_at_50%_40%,#000_25%,transparent_88%)]"
      />
      <GridBeamBackground className="opacity-35 dark:opacity-50" />

      {/* Crisp soft ambient halo behind the floating 3D globe */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-6%] top-[6%] h-[580px] w-[580px] rounded-full bg-[radial-gradient(circle,rgba(2,132,199,0.08),rgba(234,88,12,0.05)_42%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(56,189,248,0.12),rgba(249,115,22,0.07)_42%,transparent_72%)]"
      />

      <div className="relative z-10 mx-auto grid min-h-[calc(100svh-8.5rem)] max-w-7xl items-center gap-8 px-5 py-10 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-6 lg:px-10 lg:py-8">
        {/* Left: Stark Monochrome Editorial Hero Copy */}
        <div className="flex min-w-0 flex-col lg:col-span-6">
          <p className="hero-fade inline-flex w-fit items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>Cloud Solutions Architect · AWS &amp; Terraform</span>
          </p>

          <h1 className="font-display mt-5 text-[clamp(2.15rem,5vw,4.1rem)] font-semibold leading-[1.06] tracking-[-0.036em] text-foreground">
            <span className="block overflow-hidden pb-1">
              <span className="hero-mask-line block">Serverless AWS</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="hero-mask-line block">infrastructure,</span>
            </span>
            <span className="block overflow-hidden pb-1">
              <span className="hero-mask-line block">
                built to{" "}
                <span className="font-serif text-[1.12em] font-normal italic tracking-normal">
                  scale to zero.
                </span>
              </span>
            </span>
          </h1>

          <p className="hero-fade mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {PROFILE.subtitle}
          </p>

          {/* Magnetic CTA Actions */}
          <div className="hero-fade mt-7 flex flex-wrap items-center gap-5">
            <Magnetic strength={0.26}>
              <a
                href="#architecture"
                className="inline-flex h-11 items-center gap-1.5 rounded-[2px] bg-foreground px-6 text-sm font-medium text-background transition-colors hover:bg-cloud-amber hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Explore Architecture</span>
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </Magnetic>

            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1 border-b border-foreground/30 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span>GitHub</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </a>

            <a
              href={`mailto:${PROFILE.email}`}
              className="inline-flex h-9 items-center gap-1.5 border-b border-foreground/30 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Mail className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Email</span>
            </a>
          </div>

          {/* Minimal 3-Column Architectural Spec Strip */}
          <dl className="hero-fade mt-8 grid grid-cols-1 gap-4 border-t border-border/80 pt-5 sm:grid-cols-3 sm:gap-6 lg:mt-9">
            {SPEC_ITEMS.map((spec) => (
              <div key={spec.label} className="space-y-1">
                <dt className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                  {spec.label}
                </dt>
                <dd className="text-sm font-semibold tracking-tight text-foreground">
                  {spec.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Right: Open, Spacious Interactive 3D CloudFront Edge Network Globe */}
        <div className="hero-stage relative flex min-w-0 flex-col lg:col-span-6">
          {/* Whisper-quiet top telemetry row */}
          <div className="flex items-center justify-between gap-4 px-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
              <span>
                Global Edge Network
                <span className="hidden sm:inline"> · Drag to Orbit</span>
              </span>
            </span>
            <span className="hidden text-foreground/80 sm:inline">
              Origin: {EDGE_ORIGIN.region}
            </span>
          </div>

          {/* Open Floating 3D Globe */}
          <div className="relative h-[350px] w-full sm:h-[410px] lg:h-[445px]">
            <Suspense fallback={<GlobeFallback />}>
              <HeroGlobeScene
                focusedPopId={focusedPopId}
                introReady={introReady}
                scrollProgressRef={scrollProgressRef}
              />
            </Suspense>
          </div>

          {/* Minimal Edge Route Selector */}
          <div className="mt-1 flex flex-col gap-2 border-t border-border/70 pt-3">
            <div className="flex flex-wrap items-center justify-center gap-1.5 lg:flex-nowrap lg:justify-start">
              <button
                type="button"
                onClick={() => setFocusedPopId(null)}
                className={cn(
                  "cursor-pointer whitespace-nowrap rounded-[2px] border px-2.5 py-1 font-mono text-[10.5px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  focusedPopId === null
                    ? "border-foreground bg-foreground text-background"
                    : "border-border/80 bg-card/80 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                )}
              >
                Global Mesh
              </button>

              {FEATURED_POPS.map((pop) => {
                const isActive = focusedPopId === pop.id;
                return (
                  <button
                    key={pop.id}
                    type="button"
                    onClick={() =>
                      setFocusedPopId((prev) => (prev === pop.id ? null : pop.id))
                    }
                    className={cn(
                      "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-[2px] border px-2.5 py-1 font-mono text-[10.5px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isActive
                        ? "border-orange-500/60 bg-orange-500/10 font-semibold text-foreground dark:bg-orange-500/15"
                        : "border-border/80 bg-card/80 text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        isActive ? "bg-cloud-amber" : "bg-sky-500"
                      )}
                      aria-hidden="true"
                    />
                    <span>{pop.city}</span>
                    <span className="opacity-65">{pop.latencyMs}ms</span>
                  </button>
                );
              })}
            </div>

            <div className="flex min-h-5 min-w-0 items-center justify-between gap-4 px-1 font-mono text-[11px] text-muted-foreground">
              <span className="min-w-0 flex-1 truncate text-center text-foreground/85 lg:text-left">
                {focusedPop
                  ? `${focusedPop.city} (${focusedPop.region}) → ${EDGE_ORIGIN.city} (${EDGE_ORIGIN.region}) · ${focusedPop.statusLabel}`
                  : "6 CloudFront edge routes delivering HTTPS traffic to AWS eu-south-2 (Madrid)."}
              </span>
              {focusedPop ? (
                <span className="hidden shrink-0 font-semibold text-cloud-amber sm:inline">
                  {focusedPop.latencyMs}ms RTT
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
