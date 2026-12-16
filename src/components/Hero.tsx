import { useEffect, useRef } from "react";
import { ArrowDownRight, ArrowUpRight, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CloudArchitectureHub } from "@/components/CloudArchitectureHub";
import { GridBeamBackground } from "@/components/GridBeamBackground";
import { PROFILE } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const hubWrapRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Masked editorial headline choreography + staggered hero reveal
        const tl = gsap.timeline({
          defaults: { duration: 0.75, ease: "power4.out" },
        });

        tl.from(".hero-badge", {
          opacity: 0,
          y: 14,
          duration: 0.55,
          clearProps: "transform",
        })
          .from(
            ".hero-line",
            {
              yPercent: 110,
              opacity: 0,
              stagger: 0.1,
              duration: 0.85,
              clearProps: "transform",
            },
            "<0.08"
          )
          .from(
            ".hero-copy",
            {
              opacity: 0,
              y: 18,
              stagger: 0.08,
              duration: 0.65,
              ease: "power3.out",
              clearProps: "transform",
            },
            "-=0.45"
          )
          .from(
            hubWrapRef.current,
            {
              opacity: 0,
              y: 26,
              scale: 0.97,
              duration: 0.85,
              ease: "power3.out",
              clearProps: "transform",
            },
            "<0.12"
          );

        // Subtle scroll-linked depth on desktop
        if (hubWrapRef.current) {
          gsap.to(hubWrapRef.current, {
            y: -24,
            ease: "none",
            scrollTrigger: {
              trigger: heroRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }
      });

      return () => {
        ScrollTrigger.getAll().forEach((st) => {
          if (st.trigger === heroRef.current) st.kill();
        });
      };
    },
    { scope: heroRef }
  );

  // GSAP quickTo pointer-tracking ambient spotlight (desktop fine pointers only)
  useEffect(() => {
    const heroEl = heroRef.current;
    const spotEl = spotlightRef.current;
    if (!heroEl || !spotEl) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (reducedMotion || !finePointer) return;

    const xTo = gsap.quickTo(spotEl, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(spotEl, "y", { duration: 0.5, ease: "power3.out" });

    const onMove = (e: MouseEvent) => {
      const rect = heroEl.getBoundingClientRect();
      xTo(e.clientX - rect.left - 240);
      yTo(e.clientY - rect.top - 240);
      gsap.to(spotEl, { opacity: 1, duration: 0.35, overwrite: "auto" });
    };

    const onLeave = () => {
      gsap.to(spotEl, { opacity: 0, duration: 0.5, overwrite: "auto" });
    };

    heroEl.addEventListener("mousemove", onMove);
    heroEl.addEventListener("mouseleave", onLeave);
    return () => {
      heroEl.removeEventListener("mousemove", onMove);
      heroEl.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative overflow-hidden border-b border-border/70"
    >
      {/* 21st.dev Grid Beam Canvas Background */}
      <GridBeamBackground />

      {/* Pointer-following subtle ambient glow */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 h-[480px] w-[480px] rounded-full bg-radial from-amber-500/12 via-sky-500/5 to-transparent opacity-0 blur-3xl will-change-transform dark:from-amber-400/15 dark:via-sky-400/8"
      />

      <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 md:pb-24 md:pt-20 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left: Executive Cloud Architect Positioning */}
          <div className="min-w-0 lg:col-span-6">
            <div className="hero-badge mb-6 flex max-w-full flex-wrap items-center">
              <Badge
                variant="outline"
                className="max-w-full gap-2 whitespace-normal rounded-2xl border-border bg-card/90 px-3.5 py-1.5 text-left font-mono text-xs font-medium leading-snug text-foreground shadow-2xs backdrop-blur-xs sm:rounded-full"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-cloud-emerald"
                  aria-hidden="true"
                />
                <span>{PROFILE.statusBadge}</span>
              </Badge>
            </div>

            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.06]">
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block">{PROFILE.headlineTop}</span>
              </span>
              <span className="block overflow-hidden pb-1">
                <span className="hero-line block text-muted-foreground">
                  {PROFILE.headlineBottom.replace(".", "")}
                  <span className="text-cloud-amber">.</span>
                </span>
              </span>
            </h1>

            <p className="hero-copy mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {PROFILE.subtitle}
            </p>

            <div className="hero-copy mt-8 flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="min-h-11 rounded-full px-6 text-sm font-medium shadow-xs"
              >
                <a href="#featured">
                  View Cloud Architecture
                  <ArrowDownRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </a>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="min-h-11 rounded-full bg-card/85 px-5 text-sm font-medium backdrop-blur-xs"
              >
                <a
                  href={PROFILE.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub
                  <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </a>
              </Button>

              <Button
                asChild
                variant="ghost"
                size="lg"
                className="min-h-11 rounded-full px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
              >
                <a href={`mailto:${PROFILE.email}`}>
                  <Mail className="mr-1.5 h-4 w-4" aria-hidden="true" />
                  Contact
                </a>
              </Button>
            </div>

            {/* Clean factual profile metadata strip */}
            <dl className="hero-copy mt-10 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border/70 pt-6 sm:grid-cols-3">
              <div>
                <dt className="font-mono text-xs text-muted-foreground">Cloud</dt>
                <dd className="mt-0.5 text-sm font-medium text-foreground">
                  AWS ({PROFILE.region})
                </dd>
              </div>
              <div>
                <dt className="font-mono text-xs text-muted-foreground">IaC</dt>
                <dd className="mt-0.5 text-sm font-medium text-foreground">
                  Terraform &amp; CI/CD
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="font-mono text-xs text-muted-foreground">Stack</dt>
                <dd className="mt-0.5 text-sm font-medium text-foreground">
                  Node.js · C# · C++
                </dd>
              </div>
            </dl>
          </div>

          {/* Right: 21st.dev Animated AWS Serverless Hub */}
          <div ref={hubWrapRef} className="min-w-0 lg:col-span-6">
            <CloudArchitectureHub />
          </div>
        </div>
      </div>
    </section>
  );
}
