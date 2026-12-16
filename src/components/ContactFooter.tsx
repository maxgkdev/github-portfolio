import { useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { NAV_ITEMS, PROFILE } from "@/data/portfolio";

export function ContactFooter() {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <>
      {/* Closing Contact Banner */}
      <section id="contact" className="py-16 md:py-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <Card className="overflow-hidden border-border/80 bg-card shadow-sm">
            <CardContent className="relative p-7 sm:p-10 md:p-12">
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <p className="font-mono text-xs font-medium uppercase tracking-wider text-cloud-amber">
                    Get in Touch
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
                    Ready to Architect Reliable Cloud Infrastructure?
                  </h2>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                    Open to Cloud Solutions Architect, AWS Cloud Engineer, and
                    Backend Infrastructure roles. Reach out directly or inspect my
                    repositories on GitHub.
                  </p>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-5 lg:justify-end">
                  <Button
                    asChild
                    size="lg"
                    className="min-h-11 rounded-full px-6"
                  >
                    <a href={`mailto:${PROFILE.email}`}>
                      <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                      Email Max
                    </a>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleCopyEmail}
                    className="min-h-11 rounded-full px-5 font-mono text-xs"
                  >
                    {copiedEmail ? (
                      <>
                        <Check
                          className="mr-1.5 h-4 w-4 text-cloud-emerald"
                          aria-hidden="true"
                        />
                        Copied Email
                      </>
                    ) : (
                      <>
                        <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                        {PROFILE.email}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Structured Developer Footer */}
      <footer className="border-t border-border/80 bg-surface-subtle/70">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card font-mono text-xs font-semibold text-foreground">
                  {PROFILE.monogram}
                </span>
                <span className="text-sm font-semibold tracking-tight text-foreground">
                  {PROFILE.name}
                </span>
              </div>
              <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
                {PROFILE.role} · {PROFILE.statusBadge}. Serverless AWS, Terraform
                IaC, and systems engineering.
              </p>

              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-border/80 bg-card px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                <span
                  className="h-2 w-2 rounded-full bg-cloud-emerald"
                  aria-hidden="true"
                />
                <span>All static &amp; AWS demo routes operational</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
              <div>
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                  Sections
                </h3>
                <ul className="mt-3 space-y-2.5">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                  Deployments
                </h3>
                <ul className="mt-3 space-y-2.5">
                  <li>
                    <a
                      href="https://d2tjksce0qbw7r.cloudfront.net/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Recipe Keeper PWA
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="./projects/neon-escapes/index.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Neon Escape
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://hasusstudio.itch.io/lumkee"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Lumkee (Itch.io)
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                  Connect
                </h3>
                <ul className="mt-3 space-y-2.5">
                  <li>
                    <a
                      href={PROFILE.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      GitHub
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                  <li>
                    <a
                      href={PROFILE.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      LinkedIn
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </a>
                  </li>
                  <li>
                    <a
                      href={`mailto:${PROFILE.email}`}
                      className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      Email
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <Separator className="my-8" />

          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <p className="text-xs text-muted-foreground">
              &copy; {PROFILE.year} {PROFILE.name}. Engineered with precision.
            </p>
            <a
              href="#hero"
              className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Back to top
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
