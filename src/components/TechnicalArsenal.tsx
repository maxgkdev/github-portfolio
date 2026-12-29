import { useLayoutEffect, useRef, useState } from "react";
import { Cloud, Code2, Layers, ShieldCheck } from "lucide-react";
import { BlueprintDivider } from "@/components/BlueprintDivider";
import { CAPABILITIES, type DomainCapability } from "@/data/portfolio";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const ACCENT_ICON = {
  "compute-edge": Cloud,
  "security-identity": ShieldCheck,
  "iac-delivery": Layers,
  "systems-eng": Code2,
} as const;

const GLOW_CLASS: Record<DomainCapability["accent"], string> = {
  sky: "bg-[radial-gradient(ellipse_75%_65%_at_50%_20%,rgba(56,189,248,0.18),transparent_70%)]",
  emerald: "bg-[radial-gradient(ellipse_75%_65%_at_50%_20%,rgba(16,185,129,0.18),transparent_70%)]",
  amber: "bg-[radial-gradient(ellipse_75%_65%_at_50%_20%,rgba(249,115,22,0.2),transparent_70%)]",
  orange: "bg-[radial-gradient(ellipse_75%_65%_at_50%_20%,rgba(251,146,60,0.18),transparent_70%)]",
};

const DOT_CLASS: Record<DomainCapability["accent"], string> = {
  sky: "bg-sky-400",
  emerald: "bg-emerald-400",
  amber: "bg-orange-400",
  orange: "bg-orange-300",
};

export function TechnicalArsenal() {
  const [activeId, setActiveId] = useState(CAPABILITIES[0].id);
  const listRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const stageRef = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState({ top: 0, height: 48 });

  const activeIdx = CAPABILITIES.findIndex((c) => c.id === activeId);
  const active = CAPABILITIES[activeIdx] ?? CAPABILITIES[0];
  const ActiveIcon = ACCENT_ICON[active.id as keyof typeof ACCENT_ICON] ?? Cloud;

  useLayoutEffect(() => {
    const updateTick = () => {
      const list = listRef.current;
      const btn = itemRefs.current[activeId];
      if (!list || !btn) return;
      const listRect = list.getBoundingClientRect();
      const btnRect = btn.getBoundingClientRect();
      setTick({
        top: btnRect.top - listRect.top + 8,
        height: Math.max(28, btnRect.height - 16),
      });
    };

    updateTick();
    window.addEventListener("resize", updateTick);
    return () => window.removeEventListener("resize", updateTick);
  }, [activeId]);

  useGSAP(
    () => {
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReducedMotion || !stageRef.current) return;

      gsap.fromTo(
        ".frosted-skill-pill",
        { opacity: 0, y: 12, scale: 0.985 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.42,
          stagger: 0.055,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    },
    { scope: stageRef, dependencies: [activeId] }
  );

  return (
    <section
      id="skills"
      className="border-b border-border/80 bg-surface-subtle py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <BlueprintDivider
          index="04"
          label="Technical Stack"
          meta="Cloud · Security · Systems"
        />

        <div className="mb-12 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
            Tools &amp; Architecture
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Select a domain to inspect the services, tooling, and constraints behind my
            production and lab work.
          </p>
        </div>

        {/* Interactive Split Capability Accordion + Obsidian Frosted-Glass Stage */}
        <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Vertical Guide Rail + Interactive Accordion */}
          <div ref={listRef} className="relative flex flex-col justify-center border-l border-border pl-6 sm:pl-8 lg:col-span-6">
            {/* Animated active tick bar */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-[1.5px] w-[2.5px] rounded-full bg-cloud-amber transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translateY(${tick.top}px)`,
                top: 0,
                height: `${tick.height}px`,
              }}
            />

            <div className="divide-y divide-border/70">
              {CAPABILITIES.map((cap) => {
                const isSelected = cap.id === activeId;
                return (
                  <div key={cap.id} className="py-5 first:pt-2 last:pb-2">
                    <button
                      ref={(el) => {
                        itemRefs.current[cap.id] = el;
                      }}
                      type="button"
                      onClick={() => setActiveId(cap.id)}
                      aria-expanded={isSelected}
                      className="group flex w-full cursor-pointer items-baseline justify-between gap-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
                    >
                      <div className="flex items-baseline gap-4">
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold transition-colors",
                            isSelected
                              ? "text-cloud-amber"
                              : "text-muted-foreground/60 group-hover:text-foreground/70"
                          )}
                        >
                          {cap.index}
                        </span>
                        <span
                          className={cn(
                            "font-display text-2xl font-semibold tracking-[-0.03em] transition-colors sm:text-3xl",
                            isSelected
                              ? "text-foreground"
                              : "text-muted-foreground/55 group-hover:text-foreground/85"
                          )}
                        >
                          {cap.title}
                        </span>
                      </div>

                      <span className="hidden font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground sm:inline">
                        {isSelected ? "Active" : "+"}
                      </span>
                    </button>

                    {isSelected ? (
                      <div className="mt-3 pl-8 sm:pl-9">
                        <p className="font-mono text-[11px] font-medium text-cloud-amber">
                          {cap.tagline}
                        </p>
                        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
                          {cap.summary}
                        </p>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Obsidian Frosted-Glass Pill Showcase */}
          <div className="lg:col-span-6">
            <div
              ref={stageRef}
              className="bg-tactile-grain relative flex h-full min-h-[420px] flex-col justify-between overflow-hidden rounded-[4px] border border-zinc-800/80 bg-[#0b0b0e] p-6 text-zinc-100 sm:p-8"
            >
              {/* Dynamic ambient light wash synced to active domain */}
              <div
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 transition-opacity duration-500",
                  GLOW_CLASS[active.accent]
                )}
              />

              {/* Top Stage Metadata */}
              <div className="relative z-10 flex items-center justify-between border-b border-white/10 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-white/15 bg-white/[0.06] text-white backdrop-blur-md">
                    <ActiveIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
                      Active Domain · {active.index} / 04
                    </div>
                    <div className="font-display text-base font-semibold text-white">
                      {active.title}
                    </div>
                  </div>
                </div>
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    DOT_CLASS[active.accent]
                  )}
                  aria-hidden="true"
                />
              </div>

              {/* Translucent Frosted-Glass Capability Pill Stack */}
              <div key={active.id} className="relative z-10 my-6 flex flex-col gap-3">
                {active.pills.map((pill) => (
                  <div
                    key={pill.name}
                    className="frosted-skill-pill flex items-center justify-between gap-4 rounded-[3px] border border-white/12 bg-white/[0.06] px-4 py-3.5 backdrop-blur-md transition-colors hover:border-white/25 hover:bg-white/[0.09] sm:px-5"
                  >
                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 shrink-0 rounded-full",
                          DOT_CLASS[active.accent]
                        )}
                        aria-hidden="true"
                      />
                      <span className="whitespace-nowrap font-display text-sm font-semibold text-white sm:text-[15px]">
                        {pill.name}
                      </span>
                    </div>
                    <span className="hidden text-right font-mono text-[11px] leading-snug text-zinc-400 sm:inline">
                      {pill.role}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bottom Engineering Principle Footer */}
              <div className="relative z-10 flex items-center gap-2 border-t border-white/10 pt-4 font-mono text-[11px] text-zinc-400">
                <ShieldCheck
                  className="h-3.5 w-3.5 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>{active.principle}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
