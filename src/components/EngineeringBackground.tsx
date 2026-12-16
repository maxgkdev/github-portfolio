import { useRef } from "react";
import { ArrowUpRight, CheckCircle2, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { BACKGROUND_PROJECTS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function EngineeringBackground() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".bg-project-card", {
          opacity: 0,
          y: 26,
          duration: 0.65,
          stagger: 0.12,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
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
      id="history"
      ref={sectionRef}
      className="border-b border-border/70 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-cloud-amber">
            Engineering Background
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Prior Systems &amp; University Projects
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">
            Before focusing on cloud architecture, I built software fundamentals
            through university and collaborative game projects—working with custom
            physics loops, state machines, and asynchronous data pipelines.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {BACKGROUND_PROJECTS.map((project) => (
            <Card
              key={project.id}
              className="bg-project-card flex flex-col justify-between overflow-hidden border-border/80 bg-card transition-colors duration-200 hover:border-foreground/25"
            >
              <CardContent className="p-6 sm:p-7">
                <span className="font-mono text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {project.eyebrow}
                </span>

                <h3 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
                  {project.title}
                </h3>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {project.subtitle}
                </p>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {project.description}
                </p>

                <ul className="mt-5 space-y-2">
                  {project.highlights.map((bullet) => (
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

                <div className="mt-5 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="rounded-md font-mono text-xs font-normal"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>

              <CardFooter className="flex flex-wrap items-center gap-2.5 border-t border-border/60 bg-surface-subtle/40 px-6 py-4 sm:px-7">
                <Button
                  asChild
                  variant={project.isInternalPlayable ? "default" : "outline"}
                  className="min-h-11 w-full rounded-full sm:w-auto sm:px-6"
                >
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {project.isInternalPlayable ? (
                      <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ) : null}
                    {project.ctaLabel}
                    <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                  </a>
                </Button>
                {project.secondaryHref && project.secondaryCtaLabel ? (
                  <Button
                    asChild
                    variant="outline"
                    className="min-h-11 w-full rounded-full sm:w-auto sm:px-5"
                  >
                    <a
                      href={project.secondaryHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {project.secondaryCtaLabel}
                      <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>
                ) : null}
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
