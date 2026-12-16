import { useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { SKILL_GROUPS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function TechnicalArsenal() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".skill-group-card", {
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
      id="skills"
      ref={sectionRef}
      className="border-b border-border/70 bg-surface-subtle/60 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-cloud-amber">
              Technical Arsenal
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Cloud Stack &amp; Systems Tooling
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Focused on AWS serverless infrastructure, Terraform automation, security
            boundaries, and strong software engineering fundamentals.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {SKILL_GROUPS.map((group) => (
            <Card
              key={group.id}
              className="skill-group-card border-border/80 bg-card"
            >
              <CardContent className="p-6">
                <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-cloud-amber">
                  {group.eyebrow}
                </span>
                <h3 className="mt-2 text-xl font-semibold tracking-tight text-foreground">
                  {group.title}
                </h3>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {group.summary}
                </p>

                <ul className="mt-6 divide-y divide-border/70">
                  {group.items.map((item) => (
                    <li key={item.name} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="text-sm font-semibold text-foreground">
                        {item.name}
                      </div>
                      <div className="mt-1 font-mono text-xs leading-relaxed text-muted-foreground">
                        {item.detail}
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
