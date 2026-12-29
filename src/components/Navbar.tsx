import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
import { Magnetic } from "@/components/Magnetic";
import { useSmoothScroll } from "@/components/SmoothScroll";
import { cn } from "@/lib/utils";

export function Navbar() {
  const [activeHash, setActiveHash] = useState<string>("#hero");
  const [scrolled, setScrolled] = useState(false);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });
  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const navigatingRef = useRef(false);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    let rafId: number | null = null;
    const sectionIds = NAV_ITEMS.map((item) => item.href.replace("#", ""));

    const update = () => {
      rafId = null;
      setScrolled(window.scrollY > 48);
      let current = "#hero";
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 200) {
          current = `#${id}`;
        }
      }
      setActiveHash(current);
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const navEl = navRef.current;
      const activeEl = linkRefs.current[activeHash];
      if (!navEl || !activeEl) return;
      const navRect = navEl.getBoundingClientRect();
      const linkRect = activeEl.getBoundingClientRect();
      setIndicator({
        left: linkRect.left - navRect.left,
        width: linkRect.width,
        ready: true,
      });
    };

    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [activeHash]);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b backdrop-blur-md transition-all duration-300",
        scrolled
          ? "border-border/80 bg-background/88 shadow-[0_1px_14px_rgba(9,9,11,0.04)]"
          : "border-border/60 bg-background/75"
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 transition-[height] duration-300 sm:px-8 lg:px-10",
          scrolled ? "h-14" : "h-16"
        )}
      >
        {/* Left: Original geometric cloud emblem + brand */}
        <a
          href="#hero"
          aria-label="Back to top — Max González Koop"
          className="group flex shrink-0 items-center gap-2.5 rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[3px] border border-border bg-card transition-colors group-hover:border-cloud-amber/60">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" aria-hidden="true">
              <polygon
                points="12,2.5 20.5,7.25 20.5,16.75 12,21.5 3.5,16.75 3.5,7.25"
                stroke="currentColor"
                strokeWidth="1.5"
                className="text-foreground/85"
              />
              <polygon
                points="12,7 16.5,9.6 12,12.2 7.5,9.6"
                fill="#ea580c"
                fillOpacity="0.9"
              />
              <polyline
                points="7.5,13.6 12,16.2 16.5,13.6"
                stroke="#0284c7"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-semibold tracking-tight text-foreground sm:text-[15px]">
              {PROFILE.name}
            </span>
            <span className="hidden rounded-[2px] border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground xl:inline-block">
              {PROFILE.region}
            </span>
          </div>
        </a>

        {/* Center: Clean bare horizontal navigation with sliding bottom underline */}
        <nav
          ref={navRef}
          aria-label="Primary navigation"
          className="relative hidden items-center gap-6 lg:flex"
        >
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute bottom-0 left-0 h-[1.5px] bg-foreground transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              indicator.ready ? "opacity-100" : "opacity-0"
            )}
            style={{
              transform: `translateX(${indicator.left}px)`,
              width: `${indicator.width}px`,
            }}
          />
          {NAV_ITEMS.map((item) => {
            const isActive = activeHash === item.href;
            return (
              <a
                key={item.href}
                ref={(el) => {
                  linkRefs.current[item.href] = el;
                }}
                href={item.href}
                className={cn(
                  "relative z-10 whitespace-nowrap py-1.5 text-xs font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right: Theme toggle + magnetic Contact CTA + mobile sheet */}
        <div className="flex items-center gap-2">
          <ThemeToggle />

          <Magnetic strength={0.22} className="hidden sm:inline-flex">
            <Button
              asChild
              size="sm"
              className="h-9 rounded-[2px] px-4 text-xs font-medium"
            >
              <a href="#contact">
                <span>Contact</span>
                <ArrowUpRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </Button>
          </Magnetic>

          <Sheet>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Open navigation menu"
                className="h-9 w-9 rounded-[3px] lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[300px] p-6 sm:w-[340px]"
              onCloseAutoFocus={(e) => {
                if (navigatingRef.current) {
                  e.preventDefault();
                  navigatingRef.current = false;
                }
              }}
            >
              <SheetHeader className="p-0 text-left">
                <SheetTitle className="font-display text-lg font-semibold tracking-tight">
                  {PROFILE.name}
                </SheetTitle>
                <SheetDescription className="font-mono text-xs">
                  {PROFILE.role} · <span className="whitespace-nowrap">{PROFILE.region}</span>
                </SheetDescription>
              </SheetHeader>

              <Separator className="my-4" />

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {NAV_ITEMS.map((item, idx) => (
                  <SheetClose asChild key={item.href}>
                    <button
                      type="button"
                      onClick={() => {
                        navigatingRef.current = true;
                        window.setTimeout(() => scrollTo(item.href), 160);
                      }}
                      className={cn(
                        "flex min-h-11 w-full cursor-pointer items-center justify-between rounded-[3px] px-3 py-2.5 text-left text-sm font-medium transition-colors",
                        activeHash === item.href
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                      )}
                    >
                      <span>{item.label}</span>
                      <span className="font-mono text-[10px] opacity-65">0{idx + 1}</span>
                    </button>
                  </SheetClose>
                ))}
              </nav>

              <Separator className="my-5" />

              <div className="flex flex-col gap-2.5">
                <Button asChild className="min-h-11 w-full rounded-[2px]">
                  <a href={`mailto:${PROFILE.email}`}>Email Me</a>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline" className="min-h-11 rounded-[2px]">
                    <a href={PROFILE.githubUrl} target="_blank" rel="noopener noreferrer">
                      GitHub
                    </a>
                  </Button>
                  <Button asChild variant="outline" className="min-h-11 rounded-[2px]">
                    <a href={PROFILE.linkedinUrl} target="_blank" rel="noopener noreferrer">
                      LinkedIn
                    </a>
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Scroll-scrubbed reading hairline pinned under header */}
      <div aria-hidden="true" className="h-[2px] w-full bg-transparent">
        <div
          id="scroll-progress-bar"
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-sky-500 via-cloud-amber to-emerald-500 will-change-transform"
        />
      </div>
    </header>
  );
}
