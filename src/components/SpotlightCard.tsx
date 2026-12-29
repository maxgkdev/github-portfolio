import { useCallback, type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps extends HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function SpotlightCard({
  children,
  className,
  onPointerMove,
  ...props
}: SpotlightCardProps) {
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse") {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--spotlight-x",
          `${e.clientX - rect.left}px`
        );
        e.currentTarget.style.setProperty(
          "--spotlight-y",
          `${e.clientY - rect.top}px`
        );
      }
      onPointerMove?.(e);
    },
    [onPointerMove]
  );

  return (
    <div
      onPointerMove={handlePointerMove}
      className={cn(
        "spotlight-card overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs transition-colors duration-200 hover:border-foreground/20",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
