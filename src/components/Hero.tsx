import { useRef } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Cloud,
  Gamepad2,
  Mail,
  Terminal,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { FEATURED_PROJECT, HERO_SPECS, PROFILE } from "@/data/portfolio";
import { gsap, useGSAP } from "@/lib/gsap";

export function Hero() {
  const heroRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({
          defaults: { duration: 0.65, ease: "power3.out" },
        });

        tl.from(".hero-stagger", {
          opacity: 0,
          y: 22,
          stagger: 0.08,
          clearProps: "transform",
        }).from(
          ".hero-spec-card",
          {
            opacity: 0,
            y: 24,
            scale: 0.985,
            duration: 0.7,
            clearProps: "transform",
          },
          "<0.16"
        );
      });
    },
    { scope: heroRef }
  );

  return (
    <section
      id="hero"
      ref={heroRef}
      className="relative overflow-hidden border-b border-border/70"
    >
      {/* Subtle masked architectural grid */}
      <div
        aria-hidden="true"
        className="bg-architect-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_20%,#000_40%,transparent_100%)] dark:opacity-45"
      />

      <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 md:pb-24 md:pt-20 lg:px-8 lg:pb-28 lg:pt-24">
        <div className="grid items-start gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left: Architectural Positioning */}
          <div className="min-w-0 lg:col-span-7">
            <div className="hero-stagger mb-6 flex max-w-full flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="max-w-full gap-2 whitespace-normal rounded-2xl border-border bg-card/90 px-3.5 py-1.5 text-left font-mono text-xs font-medium leading-snug text-foreground shadow-2xs sm:rounded-full"
              >
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cloud-emerald opacity-60 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-cloud-emerald" />
                </span>
                <span>{PROFILE.statusBadge}</span>
              </Badge>
            </div>

            <h1 className="hero-stagger text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl lg:leading-[1.06]">
              {PROFILE.headlineTop}
              <br />
              <span className="text-muted-foreground">
                {PROFILE.headlineBottom.replace(".", "")}
              </span>
              <span className="text-cloud-amber">.</span>
            </h1>

            <p className="hero-stagger mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {PROFILE.subtitle}
            </p>

            <div className="hero-stagger mt-8 flex flex-wrap items-center gap-3">
              <Button
                asChild
                size="lg"
                className="min-h-11 rounded-full px-6 text-sm font-medium shadow-xs"
              >
                <a href="#featured">
                  Explore Cloud Architecture
                  <ArrowDownRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                </a>
              </Button>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="min-h-11 rounded-full bg-card/80 px-5 text-sm font-medium"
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
          </div>

          {/* Right: Infrastructure Spec Sheet Card */}
          <div className="hero-spec-card min-w-0 lg:col-span-5">
            <Card className="overflow-hidden border-border/80 bg-card/95 shadow-sm backdrop-blur-xs">
              <div className="flex items-center justify-between gap-2 border-b border-border/80 bg-surface-subtle px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-2 font-mono text-xs font-medium text-foreground">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-cloud-amber" aria-hidden="true" />
                  <span className="truncate">architect.profile.hcl</span>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs font-medium text-cloud-emerald">
                  <span className="h-1.5 w-1.5 rounded-full bg-cloud-emerald" aria-hidden="true" />
                  PRODUCTION
                </span>
              </div>

              <CardContent className="p-5 sm:p-6">
                <dl className="divide-y divide-border/70">
                  {HERO_SPECS.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <dt className="font-mono text-xs text-muted-foreground">
                        {spec.label}
                      </dt>
                      <dd className="text-sm font-medium text-foreground sm:text-right">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <Separator className="my-5" />

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <a
                    href={FEATURED_PROJECT.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-11 items-center justify-between rounded-lg border border-border/80 bg-surface-subtle/80 px-3.5 py-2.5 text-xs transition-colors hover:border-cloud-amber/60 hover:bg-secondary/60"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <Cloud className="h-3.5 w-3.5 text-cloud-amber" aria-hidden="true" />
                      AWS Live PWA
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </a>

                  <a
                    href="./projects/neon-escapes/index.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex min-h-11 items-center justify-between rounded-lg border border-border/80 bg-surface-subtle/80 px-3.5 py-2.5 text-xs transition-colors hover:border-cloud-amber/60 hover:bg-secondary/60"
                  >
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <Gamepad2 className="h-3.5 w-3.5 text-cloud-sky" aria-hidden="true" />
                      Play Neon Escape
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </a>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
