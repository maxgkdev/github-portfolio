import { lazy, Suspense, useRef, useState } from "react";
import { ArrowUpRight, CheckCircle2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BlueprintDivider } from "@/components/BlueprintDivider";
import { SpotlightCard } from "@/components/SpotlightCard";
import { Magnetic } from "@/components/Magnetic";
import { BACKGROUND_PROJECTS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const PhaseblitzModal = lazy(() =>
  import("@/components/PhaseblitzModal").then((m) => ({
    default: m.PhaseblitzModal,
  }))
);

export function EngineeringBackground() {
  const sectionRef = useRef<HTMLElement>(null);
  const [gameOpen, setGameOpen] = useState(false);
  const [hasOpenedGame, setHasOpenedGame] = useState(false);

  const openGame = () => {
    setHasOpenedGame(true);
    setGameOpen(true);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.batch(".systems-card", {
          start: "top 86%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { opacity: 0, y: 24 },
              {
                opacity: 1,
                y: 0,
                duration: 0.65,
                stagger: 0.14,
                ease: "power2.out",
                clearProps: "transform",
              }
            ),
        });
      });

      return () => {
        ScrollTrigger.getAll().forEach((st) => {
          if (st.trigger && sectionRef.current?.contains(st.trigger as Node)) {
            st.kill();
          }
        });
      };
    },
    { scope: sectionRef }
  );

  const phaseblitz = BACKGROUND_PROJECTS.find((p) => p.isInternalPlayable);
  const lumkee = BACKGROUND_PROJECTS.find((p) => !p.isInternalPlayable);

  return (
    <section
      id="history"
      ref={sectionRef}
      className="border-b border-border/80 bg-background py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <BlueprintDivider
          index="03"
          label="Prior Systems Work"
          meta="Vanilla JS · Box2D · C++"
        />

        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
            Before Cloud:{" "}
            <span className="font-serif text-[1.12em] font-normal italic tracking-normal">
              Game Engines
            </span>
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Before focusing on AWS, I wrote a 2D physics engine in vanilla JavaScript
            and built collaborative gameplay systems — where I learned state machines,
            async pipelines, and debugging under constraints.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-12">
          {/* PHASEBLITZ — Playable Feature Bento (7 cols) */}
          {phaseblitz ? (
            <SpotlightCard className="systems-card group flex flex-col overflow-hidden rounded-[4px] border border-border bg-card lg:col-span-7">
              <button
                type="button"
                onClick={openGame}
                aria-label="Launch PHASEBLITZ playable game inline"
                className="relative z-10 block aspect-[16/9] w-full cursor-pointer overflow-hidden border-b border-border bg-[#09090b] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <img
                  src="./phaseblitz-preview.png"
                  alt="PHASEBLITZ cyberpunk skyline gameplay preview"
                  width={1280}
                  height={720}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/15" />

                <div className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-[2px] border border-white/20 bg-black/65 px-2.5 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-xs">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                    aria-hidden="true"
                  />
                  3 Stages · Live Cloud WR
                </div>

                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="inline-flex h-10 items-center gap-2 rounded-[2px] border border-white/35 bg-black/70 px-5 font-mono text-xs font-semibold text-white backdrop-blur-md transition-all duration-200 group-hover:border-cloud-amber group-hover:bg-cloud-amber">
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Launch Engine
                  </span>
                </div>
              </button>

              <div className="relative z-10 flex flex-1 flex-col justify-between p-6 sm:p-7">
                <div>
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    <span className="text-foreground">03.1</span> · {phaseblitz.eyebrow}
                  </span>

                  <h3 className="font-display mt-2.5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
                    {phaseblitz.title}
                  </h3>
                  <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {phaseblitz.subtitle}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {phaseblitz.description}
                  </p>

                  <ul className="mt-4 space-y-2">
                    {phaseblitz.highlights.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground sm:text-sm"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cloud-amber"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-5">
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {phaseblitz.tags.join(" · ")}
                  </span>

                  <div className="flex flex-wrap items-center gap-4">
                    <Magnetic strength={0.22}>
                      <Button
                        type="button"
                        size="sm"
                        onClick={openGame}
                        className="h-9 rounded-[2px] px-4 text-xs"
                      >
                        <Play className="mr-1.5 h-3 w-3 fill-current" aria-hidden="true" />
                        Play in Browser
                      </Button>
                    </Magnetic>
                    {phaseblitz.secondaryHref && phaseblitz.secondaryCtaLabel ? (
                      <a
                        href={phaseblitz.secondaryHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 border-b border-foreground/35 pb-0.5 text-xs font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span>{phaseblitz.secondaryCtaLabel}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </div>
              </div>
            </SpotlightCard>
          ) : null}

          {/* Lumkee — Clean Collaborative Systems Bento (5 cols) */}
          {lumkee ? (
            <SpotlightCard className="systems-card group flex flex-col justify-between rounded-[4px] border border-border bg-card p-6 sm:p-7 lg:col-span-5">
              <div className="relative z-10">
                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                  <span className="text-foreground">03.2</span> · {lumkee.eyebrow}
                </span>

                <h3 className="font-display mt-5 text-2xl font-semibold tracking-[-0.025em] text-foreground">
                  {lumkee.title}
                </h3>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                  {lumkee.subtitle}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {lumkee.description}
                </p>

                <div className="mt-6 border-t border-border/70 pt-5">
                  <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Key Contributions
                  </h4>
                  <ul className="mt-3 space-y-2.5">
                    {lumkee.highlights.map((bullet) => (
                      <li
                        key={bullet}
                        className="flex items-start gap-2.5 text-sm leading-relaxed text-muted-foreground"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-cloud-amber"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="relative z-10 mt-8 flex flex-col gap-4 border-t border-border/70 pt-5">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {lumkee.tags.join(" · ")}
                </span>

                <a
                  href={lumkee.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-fit items-center gap-1 border-b border-foreground/35 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>{lumkee.ctaLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                </a>
              </div>
            </SpotlightCard>
          ) : null}
        </div>
      </div>

      {hasOpenedGame ? (
        <Suspense fallback={null}>
          <PhaseblitzModal open={gameOpen} onOpenChange={setGameOpen} />
        </Suspense>
      ) : null}
    </section>
  );
}
