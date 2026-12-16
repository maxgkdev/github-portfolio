import { useRef, useState } from "react";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  KeyRound,
  Network,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArchitectureTopology } from "@/components/ArchitectureTopology";
import { TerraformCodeBlock } from "@/components/TerraformCodeBlock";
import { FEATURED_PROJECT } from "@/data/portfolio";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export function FeaturedArchitecture() {
  const sectionRef = useRef<HTMLElement>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(".featured-reveal", {
          opacity: 0,
          y: 26,
          duration: 0.7,
          stagger: 0.1,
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

  const handleCopyCredentials = async () => {
    try {
      await navigator.clipboard.writeText(FEATURED_PROJECT.demoCredentials);
      setCopiedCreds(true);
      window.setTimeout(() => setCopiedCreds(false), 2400);
    } catch {
      setCopiedCreds(true);
    }
  };

  return (
    <section
      id="featured"
      ref={sectionRef}
      className="border-b border-border/70 py-16 md:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="featured-reveal mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-cloud-amber">
              Featured Infrastructure
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Production AWS Case Study
            </h2>
          </div>
          <Badge
            variant="outline"
            className="w-fit rounded-full font-mono text-xs text-muted-foreground"
          >
            {FEATURED_PROJECT.regionLabel}
          </Badge>
        </div>

        <Card className="featured-reveal overflow-hidden border-border/80 bg-card shadow-sm">
          <CardContent className="p-5 sm:p-8 lg:p-10">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
              {/* Left Column: Narrative, Highlights & Actions */}
              <div className="flex min-w-0 flex-col lg:col-span-5">
                <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cloud-amber">
                  {FEATURED_PROJECT.eyebrow}
                </span>

                <h3 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {FEATURED_PROJECT.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {FEATURED_PROJECT.summary}
                </p>

                <ul className="mt-6 space-y-3">
                  {FEATURED_PROJECT.highlights.map((item) => (
                    <li key={item.service} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-cloud-amber"
                        aria-hidden="true"
                      />
                      <span className="leading-relaxed text-muted-foreground">
                        <strong className="font-semibold text-foreground">
                          {item.service}:
                        </strong>{" "}
                        {item.detail}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 flex flex-wrap gap-1.5">
                  {FEATURED_PROJECT.tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="rounded-md font-mono text-[11px] font-medium"
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>

                {/* Action Cluster + Recruiter Demo Credentials */}
                <div className="mt-7 flex flex-wrap items-center gap-2.5">
                  <Button asChild className="min-h-11 rounded-full px-5">
                    <a
                      href={FEATURED_PROJECT.liveDemoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Live Demo
                      <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>

                  <Button
                    asChild
                    variant="outline"
                    className="min-h-11 rounded-full px-5"
                  >
                    <a
                      href={FEATURED_PROJECT.sourceCodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Source Code
                      <ArrowUpRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </a>
                  </Button>

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleCopyCredentials}
                    className="min-h-11 rounded-full px-4 font-medium"
                  >
                    {copiedCreds ? (
                      <>
                        <Check
                          className="mr-1.5 h-4 w-4 text-cloud-emerald"
                          aria-hidden="true"
                        />
                        Copied Guest Login
                      </>
                    ) : (
                      <>
                        <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        Copy Demo Login
                      </>
                    )}
                  </Button>
                </div>

                <div
                  aria-live="polite"
                  className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-border/70 bg-surface-subtle px-3.5 py-2.5 font-mono text-xs text-muted-foreground"
                >
                  <KeyRound
                    className="h-3.5 w-3.5 shrink-0 text-cloud-amber"
                    aria-hidden="true"
                  />
                  <span className="text-foreground">Recruiter guest:</span>
                  <span className="break-all">{FEATURED_PROJECT.demoCredentials}</span>
                </div>
              </div>

              {/* Right Column: Interactive Topology / Terraform / Well-Architected Tabs */}
              <div className="min-w-0 lg:col-span-7">
                <div className="rounded-2xl border border-border/80 bg-surface-subtle/80 p-3.5 sm:p-5">
                  <Tabs defaultValue="topology" className="w-full">
                    <TabsList className="mb-4 grid h-auto w-full grid-cols-3 rounded-xl bg-secondary/90 p-1">
                      <TabsTrigger
                        value="topology"
                        className="min-h-9 gap-1.5 rounded-lg px-2 py-2 text-xs font-medium sm:text-sm"
                      >
                        <Network className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block" aria-hidden="true" />
                        <span>Topology</span>
                      </TabsTrigger>
                      <TabsTrigger
                        value="iac"
                        className="min-h-9 gap-1.5 rounded-lg px-2 py-2 text-xs font-medium sm:text-sm"
                      >
                        <Code2 className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block" aria-hidden="true" />
                        <span>Terraform</span>
                      </TabsTrigger>
                      <TabsTrigger
                        value="well-architected"
                        className="min-h-9 gap-1.5 rounded-lg px-2 py-2 text-xs font-medium sm:text-sm"
                      >
                        <ShieldCheck className="hidden h-3.5 w-3.5 shrink-0 sm:inline-block" aria-hidden="true" />
                        <span>Pillars</span>
                      </TabsTrigger>
                    </TabsList>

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
                      <div className="grid gap-3 sm:grid-cols-2">
                        {FEATURED_PROJECT.wellArchitected.map((item) => (
                          <div
                            key={item.pillar}
                            className="rounded-xl border border-border/80 bg-card p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cloud-amber">
                                {item.pillar}
                              </span>
                            </div>
                            <h4 className="mt-1.5 text-sm font-semibold text-foreground">
                              {item.focus}
                            </h4>
                            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                              {item.implementation}
                            </p>
                          </div>
                        ))}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
