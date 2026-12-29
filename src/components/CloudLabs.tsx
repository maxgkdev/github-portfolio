import { useRef } from "react";
import { ArrowUpRight, CheckCircle2 } from "lucide-react";
import { BlueprintDivider } from "@/components/BlueprintDivider";
import { SpotlightCard } from "@/components/SpotlightCard";
import { CLOUD_LABS } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function CloudLabs() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.batch(".lab-bento-card", {
          start: "top 86%",
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { opacity: 0, y: 22 },
              {
                opacity: 1,
                y: 0,
                duration: 0.6,
                stagger: 0.12,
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

  return (
    <section
      id="labs"
      ref={sectionRef}
      className="border-b border-border/80 bg-surface-subtle/60 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
        <BlueprintDivider
          index="02"
          label="Cloud & DevSecOps Labs"
          meta="Certification Practice"
        />

        <div className="mb-10 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <h2 className="font-display text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">
            Labs &amp; Sandboxes
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Smaller repositories from AWS Solutions Architect Associate preparation —
            IAM boundary checks, CLI scripts, and pipeline security templates.
          </p>
        </div>

        <div className="grid divide-y divide-border overflow-hidden rounded-[4px] border border-border bg-card md:grid-cols-2 md:divide-x md:divide-y-0">
          {CLOUD_LABS.map((lab, idx) => (
            <SpotlightCard
              key={lab.id}
              className="lab-bento-card group flex flex-col justify-between rounded-none border-0 p-6 transition-colors hover:bg-surface-subtle/40 sm:p-8"
            >
              <div className="relative z-10">
                <span className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
                  <span className="text-foreground">02.{idx + 1}</span> · {lab.eyebrow}
                </span>

                <h3 className="font-display mt-4 text-2xl font-semibold tracking-[-0.025em] text-foreground">
                  {lab.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {lab.description}
                </p>

                <ul className="mt-4 space-y-1.5">
                  {lab.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground sm:text-[13px]"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cloud-amber"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-5">
                <span className="font-mono text-[11px] text-muted-foreground">
                  {lab.tags.join(" · ")}
                </span>

                <a
                  href={lab.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 border-b border-foreground/35 pb-0.5 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Repository</span>
                  <ArrowUpRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </section>
  );
}
