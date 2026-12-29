import { useRef } from "react";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface BlueprintDividerProps {
  index: string;
  label: string;
  meta?: string;
  className?: string;
}

export function BlueprintDivider({
  index,
  label,
  meta,
  className,
}: BlueprintDividerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (!wrapRef.current || !lineRef.current) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          lineRef.current,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.75,
            ease: "power3.out",
            scrollTrigger: {
              trigger: wrapRef.current,
              start: "top 88%",
              once: true,
            },
          }
        );
      });

      return () => {
        ScrollTrigger.getAll().forEach((st) => {
          if (st.trigger === wrapRef.current) st.kill();
        });
      };
    },
    { scope: wrapRef }
  );

  return (
    <div ref={wrapRef} className={cn("mb-8", className)}>
      <div className="flex items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
        <span>
          <span className="text-foreground">{index}</span> · {label}
        </span>
        {meta ? <span className="hidden sm:inline">{meta}</span> : null}
      </div>
      <div className="mt-3 h-px w-full overflow-hidden bg-border/50">
        <div
          ref={lineRef}
          className="h-full w-full origin-left bg-border will-change-transform"
        />
      </div>
    </div>
  );
}
