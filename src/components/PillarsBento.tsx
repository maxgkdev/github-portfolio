import { useRef } from "react";
import { Cpu, Layers, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ARCHITECTURAL_PILLARS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

const ICON_MAP = {
  layers: Layers,
  shield: ShieldCheck,
  cpu: Cpu,
} as const;

export function PillarsBento() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".pillar-card", {
          opacity: 0,
          y: 24,
          duration: 0.6,
          stagger: 0.1,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 82%",
            once: true,
          },
        });
      });

      return () => {
        ScrollTrigger.getAll().forEach((st) => {
          if (st.trigger === sectionRef.current) st.kill();
        });
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      id="principles"
      ref={sectionRef}
      className="border-b border-border/70 bg-surface-subtle/60 py-14 md:py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-cloud-amber">
              Architecture Philosophy
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              How I Design Production Systems
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Combining AWS Well-Architected guardrails with the state determinism and
            performance discipline learned from low-level engine engineering.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {ARCHITECTURAL_PILLARS.map((pillar) => {
            const Icon = ICON_MAP[pillar.icon];
            return (
              <Card
                key={pillar.id}
                className="pillar-card flex flex-col justify-between border-border/80 bg-card transition-colors duration-200 hover:border-foreground/25"
              >
                <CardContent className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        {pillar.eyebrow}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-border/80 bg-surface-subtle text-foreground">
                        <Icon className="h-4 w-4 text-cloud-amber" aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-5 text-lg font-semibold tracking-tight text-foreground">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                      {pillar.description}
                    </p>
                  </div>

                  <div className="mt-6 flex items-baseline gap-2.5 border-t border-border/70 pt-4">
                    <span className="font-mono text-xl font-semibold tracking-tight text-foreground">
                      {pillar.metric}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {pillar.metricLabel}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
