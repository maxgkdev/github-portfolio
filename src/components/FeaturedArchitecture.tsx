import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Code2,
  Copy,
  KeyRound,
  Network,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BlueprintDivider } from "@/components/BlueprintDivider";
import { ArchitectureTopology } from "@/components/ArchitectureTopology";
import { TerraformCodeBlock } from "@/components/TerraformCodeBlock";
import { Magnetic } from "@/components/Magnetic";
import { FEATURED_PROJECT } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function FeaturedArchitecture() {
  const sectionRef = useRef<HTMLElement>(null);
  const workbenchRef = useRef<HTMLDivElement>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".featured-fade", {
          opacity: 0,
          y: 22,
          duration: 0.65,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 82%",
            once: true,
          },
        });

        if (workbenchRef.current) {
          gsap.fromTo(
            workbenchRef.current,
            { clipPath: "inset(5% 0% 0% 0% round 4px)", opacity: 0.25, y: 22 },
            {
              clipPath: "inset(0% 0% 0% 0% round 4px)",
              opacity: 1,
              y: 0,
              duration: 0.8,
              ease: "power3.out",
              clearProps: "clipPath,transform",
              scrollTrigger: {
                trigger: workbenchRef.current,
                start: "top 84%",
                once: true,
              },
            }
          );
        }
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

  const handleCopyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(FEATURED_PROJECT.demoCredentials);
      setCopiedCreds(true);
      window.setTimeout(() => setCopiedCreds(false), 2400);
    } catch {
      setCopiedCreds(false);
    }
  };

  return (
    <section
      id="featured"
      ref={sectionRef}
      className="border-b border-border/80 bg-background py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <BlueprintDivider
          index="01"
          label="Production Case Study"
          meta={FEATURED_PROJECT.regionLabel}
        />

        {/* 12-Column Narrative + Real Shipped App Preview */}
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="min-w-0 lg:col-span-6">
            <p className="featured-fade font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              {FEATURED_PROJECT.eyebrow}
            </p>
            <h2 className="featured-fade font-display mt-3 text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-5xl">
              {FEATURED_PROJECT.title}
            </h2>
            <p className="featured-fade mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
              {FEATURED_PROJECT.summary}
            </p>

            {/* Quiet inline monospace stack list (no pill soup) */}
            <p className="featured-fade mt-5 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {FEATURED_PROJECT.tags.join(" · ")}
            </p>

            <div className="featured-fade mt-7 flex flex-wrap items-center gap-5">
              <Magnetic strength={0.24}>
                <Button asChild className="h-10 rounded-[2px] px-5 text-sm">
                  <a
                    href={FEATURED_PROJECT.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Live Demo
                    <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
              </Magnetic>

              <a
                href={FEATURED_PROJECT.sourceCodeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-1 border-b border-foreground/35 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Source Code</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
              </a>
            </div>

            <button
              type="button"
              onClick={handleCopyCredentials}
              aria-live="polite"
              className="featured-fade group mt-5 inline-flex w-fit max-w-full cursor-pointer items-center gap-2 border-b border-border pb-1 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <KeyRound className="h-3.5 w-3.5 shrink-0 text-cloud-amber" aria-hidden="true" />
              <span className="shrink-0 text-foreground">Demo login:</span>
              <span className="truncate">{FEATURED_PROJECT.demoCredentials}</span>
              {copiedCreds ? (
                <Check className="ml-0.5 h-3.5 w-3.5 shrink-0 text-cloud-emerald" aria-hidden="true" />
              ) : (
                <Copy className="ml-0.5 h-3.5 w-3.5 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Right: Real Live App Screenshot inside Minimal Browser Frame */}
          <div className="featured-fade min-w-0 lg:col-span-6">
            <a
              href={FEATURED_PROJECT.liveDemoUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open live Recipe Keeper PWA"
              className="group block overflow-hidden rounded-[4px] border border-border bg-card transition-colors duration-300 hover:border-foreground/30"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-subtle px-3.5 py-2.5 font-mono text-[10px] text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-2">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span className="truncate">d2tjksce0qbw7r.cloudfront.net</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 transition-colors group-hover:text-foreground">
                  <span>Live</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#faf6f1]">
                <img
                  src="./recipe-keeper-preview.png"
                  alt="Recipe Keeper live AI extractor screen showing Scan Photo, Import Link, and Manual tabs"
                  width={1024}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full origin-top-left scale-[1.018] object-cover object-left-top transition-transform duration-700 group-hover:scale-[1.04]"
                />
              </div>
            </a>
          </div>
        </div>

        {/* Before / After Migration Delta Strip */}
        <div className="featured-fade mt-12 grid divide-y divide-border overflow-hidden rounded-[4px] border border-border bg-surface-subtle/55 md:grid-cols-3 md:divide-x md:divide-y-0">
          {FEATURED_PROJECT.migrationDeltas.map((delta, idx) => (
            <div key={delta.area} className="p-5 sm:p-6">
              <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                <span className="text-foreground">01.{idx + 1}</span> · {delta.area}
              </div>
              <div className="mt-3 space-y-2 text-xs leading-relaxed sm:text-[13px]">
                <p className="text-muted-foreground">
                  <span className="mr-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground/80">
                    Before:
                  </span>
                  {delta.before}
                </p>
                <p className="text-foreground">
                  <span className="mr-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-cloud-emerald">
                    After:
                  </span>
                  {delta.after}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Full-Width Interactive Workbench with Clip-Path Curtain Reveal */}
        <div
          ref={workbenchRef}
          className="mt-6 overflow-hidden rounded-[4px] border border-border bg-card p-4 will-change-[clip-path,transform] sm:p-6"
        >
          <Tabs defaultValue="topology" className="w-full">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-border/70 pb-4">
              <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                Interactive Architecture Workbench
              </div>
              <TabsList className="grid h-auto w-full grid-cols-3 rounded-[3px] bg-surface-subtle p-1 ring-1 ring-border sm:w-auto">
                <TabsTrigger
                  value="topology"
                  className="min-h-8 gap-1.5 rounded-[2px] px-3.5 py-1 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs"
                >
                  <Network className="hidden h-3.5 w-3.5 sm:inline-block" aria-hidden="true" />
                  <span>Topology</span>
                </TabsTrigger>
                <TabsTrigger
                  value="iac"
                  className="min-h-8 gap-1.5 rounded-[2px] px-3.5 py-1 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs"
                >
                  <Code2 className="hidden h-3.5 w-3.5 sm:inline-block" aria-hidden="true" />
                  <span>Terraform</span>
                </TabsTrigger>
                <TabsTrigger
                  value="well-architected"
                  className="min-h-8 gap-1.5 rounded-[2px] px-3.5 py-1 text-xs font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-xs"
                >
                  <ShieldCheck className="hidden h-3.5 w-3.5 sm:inline-block" aria-hidden="true" />
                  <span>Pillars</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="topology" className="mt-0">
              <ArchitectureTopology />
            </TabsContent>

            <TabsContent value="iac" className="mt-0">
              <TerraformCodeBlock
                code={FEATURED_PROJECT.terraformSnippet}
                filename="main.tf"
              />
            </TabsContent>

            <TabsContent value="well-architected" className="mt-0">
              <div className="grid divide-y divide-border rounded-[4px] border border-border bg-surface-subtle/50 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
                {FEATURED_PROJECT.wellArchitected.map((item, idx) => (
                  <div key={item.pillar} className="p-5 sm:p-6">
                    <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                      0{idx + 1} · {item.pillar}
                    </span>
                    <h4 className="font-display mt-2.5 text-base font-semibold text-foreground">
                      {item.focus}
                    </h4>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                      {item.implementation}
                    </p>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </section>
  );
}
