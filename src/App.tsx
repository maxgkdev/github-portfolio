import { useCallback, useEffect, useRef, useState } from "react";
import { SmoothScrollProvider } from "@/components/SmoothScroll";
import { Preloader } from "@/components/Preloader";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { PinnedArchitectureStory } from "@/components/PinnedArchitectureStory";
import { FeaturedArchitecture } from "@/components/FeaturedArchitecture";
import { CloudLabs } from "@/components/CloudLabs";
import { EngineeringBackground } from "@/components/EngineeringBackground";
import { TechnicalArsenal } from "@/components/TechnicalArsenal";
import { ArchitecturalTicker } from "@/components/ArchitecturalTicker";
import { ContactFooter } from "@/components/ContactFooter";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

function shouldSkipIntroOnLoad(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export default function App() {
  const appRef = useRef<HTMLDivElement>(null);
  const [introActive, setIntroActive] = useState(() => !shouldSkipIntroOnLoad());
  const [introReady, setIntroReady] = useState(() => shouldSkipIntroOnLoad());
  const [introKey, setIntroKey] = useState(0);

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

  const handleRevealStart = useCallback(() => {
    setIntroReady(true);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroActive(false);
    setIntroReady(true);
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setIntroReady(false);
    setIntroKey((k) => k + 1);
    setIntroActive(true);
  }, []);

  return (
    <SmoothScrollProvider>
      <div
        ref={appRef}
        className="min-h-screen bg-background text-foreground"
      >
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[2px] focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to main content
        </a>

        <Preloader
          key={introKey}
          active={introActive}
          onRevealStart={handleRevealStart}
          onComplete={handleIntroComplete}
        />

        <Navbar />

        <main id="main-content">
          <Hero introReady={introReady} />
          <PinnedArchitectureStory />
          <FeaturedArchitecture />
          <CloudLabs />
          <EngineeringBackground />
          <TechnicalArsenal />
          <ArchitecturalTicker />
          <ContactFooter onReplayIntro={handleReplayIntro} />
        </main>
      </div>
    </SmoothScrollProvider>
  );
}
