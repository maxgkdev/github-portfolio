import { useEffect, useState } from "react";
import { ArrowUpRight, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { NAV_ITEMS, PROFILE } from "@/data/portfolio";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [activeHash, setActiveHash] = useState<string>("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);

      const sectionIds = NAV_ITEMS.map((item) => item.href.replace("#", ""));
      let current = "";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 140) {
          current = `#${id}`;
        }
      }
      setActiveHash(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-colors duration-200",
        scrolled
          ? "border-b border-border/80 bg-background/85 backdrop-blur-md"
          : "border-b border-transparent bg-background/60 backdrop-blur-sm"
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#hero"
          className="group inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card font-mono text-xs font-semibold tracking-tight text-foreground shadow-xs transition-colors group-hover:border-cloud-amber/60">
            {PROFILE.monogram}
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-semibold tracking-tight text-foreground">
              {PROFILE.name}
            </span>
            <span className="hidden font-mono text-xs text-muted-foreground lg:inline">
              {PROFILE.role}
            </span>
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 md:flex lg:gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeHash === item.href;
            return (
              <a
                key={item.href}
                href={item.href}
                className={cn(
                  "whitespace-nowrap rounded-md px-2 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:px-3 lg:text-sm",
                  isActive
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

          <Button
            asChild
            size="sm"
            className="hidden h-9 shrink-0 rounded-full px-3 font-medium md:inline-flex lg:px-4"
          >
            <a
              href={PROFILE.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
              <ArrowUpRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </Button>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Open navigation menu"
                className="h-9 w-9 rounded-full md:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[300px] p-6 sm:w-[340px]">
              <SheetHeader className="p-0 text-left">
                <SheetTitle className="font-semibold tracking-tight">
                  {PROFILE.name}
                </SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  {PROFILE.role} · <span className="whitespace-nowrap">{PROFILE.region}</span>
                </SheetDescription>
              </SheetHeader>

              <Separator className="my-4" />

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => (
                  <SheetClose asChild key={item.href}>
                    <a
                      href={item.href}
                      className={cn(
                        "flex min-h-11 items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                        activeHash === item.href
                          ? "bg-secondary text-foreground"
                          : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                      )}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[11px] text-muted-foreground/70">
                        {item.href}
                      </span>
                    </a>
                  </SheetClose>
                ))}
              </nav>

              <Separator className="my-5" />

              <div className="flex flex-col gap-2.5">
                <Button asChild className="min-h-11 w-full rounded-full">
                  <a href={`mailto:${PROFILE.email}`}>Email Me</a>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="min-h-11 rounded-full">
                    <a
                      href={PROFILE.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="min-h-11 rounded-full">
                    <a
                      href={PROFILE.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      LinkedIn
                    </a>
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* GSAP ScrollTrigger reading progress hairline */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full bg-transparent"
      >
        <div
          id="scroll-progress-bar"
          className="h-full w-full origin-left scale-x-0 bg-cloud-amber will-change-transform"
        />
      </div>
    </header>
  );
}
