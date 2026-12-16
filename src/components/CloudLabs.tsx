import { useRef } from "react";
import { ArrowUpRight, FlaskConical, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { CLOUD_LABS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function CloudLabs() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".lab-card", {
          opacity: 0,
          y: 24,
          duration: 0.6,
          stagger: 0.12,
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
      id="labs"
      ref={sectionRef}
      className="border-b border-border/70 bg-surface-subtle/60 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-cloud-amber">
              Continuous Practice
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Cloud &amp; DevSecOps Labs
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Supporting repositories documenting hands-on AWS Solutions Architect
            Associate preparation and security-first backend workflows.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {CLOUD_LABS.map((lab, idx) => {
            const Icon = idx === 0 ? FlaskConical : ShieldAlert;
            return (
              <Card
                key={lab.id}
                className="lab-card flex flex-col justify-between border-border/80 bg-card transition-colors duration-200 hover:border-foreground/25"
              >
                <CardContent className="p-6 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {lab.eyebrow}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border/80 bg-surface-subtle">
                      <Icon className="h-4 w-4 text-cloud-amber" aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="mt-4 text-xl font-bold tracking-tight text-foreground">
                    {lab.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                    {lab.description}
                  </p>

                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {lab.tags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="rounded-md font-mono text-[11px] font-medium"
                      >
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>

                <CardFooter className="border-t border-border/60 bg-surface-subtle/40 px-6 py-4 sm:px-7">
                  <Button
                    asChild
                    variant="outline"
                    className="min-h-11 w-full rounded-full sm:w-auto sm:px-5"
                  >
                    <a
                      href={lab.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Repository
                      <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
