import { useEffect, useRef } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { PillarsBento } from "@/components/PillarsBento";
import { FeaturedArchitecture } from "@/components/FeaturedArchitecture";
import { CloudLabs } from "@/components/CloudLabs";
import { EngineeringBackground } from "@/components/EngineeringBackground";
import { TechnicalArsenal } from "@/components/TechnicalArsenal";
import { ContactFooter } from "@/components/ContactFooter";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

export default function App() {
  const appRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.to("#scroll-progress-bar", {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            trigger: appRef.current,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
          },
        });
      });
    },
    { scope: appRef }
  );

  // Refresh ScrollTrigger positions once web fonts settle
  useEffect(() => {
    let active = true;
    if ("fonts" in document) {
      document.fonts.ready.then(() => {
        if (active) ScrollTrigger.refresh();
      });
    }
    return () => {
      active = false;
    };
  }, []);

  return (
    <TooltipProvider>
      <div
        ref={appRef}
        className="min-h-screen bg-background text-foreground"
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to main content
        </a>

        <Navbar />

        <main id="main-content">
          <Hero />
          <PillarsBento />
          <FeaturedArchitecture />
          <CloudLabs />
          <EngineeringBackground />
          <TechnicalArsenal />
          <ContactFooter />
        </main>
      </div>
    </TooltipProvider>
  );
}
