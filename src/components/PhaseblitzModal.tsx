import { useEffect, useRef, useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { ExternalLink, Gamepad2, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PhaseblitzModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const STAGE_NATURAL_WIDTH = 820;
const STAGE_NATURAL_HEIGHT = 620;

export function PhaseblitzModal({ open, onOpenChange }: PhaseblitzModalProps) {
  const [reloadKey, setReloadKey] = useState(0);
  const [scale, setScale] = useState(0.85);
  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!open || !stageEl) return;

    const updateScale = () => {
      const rect = stageEl.getBoundingClientRect();
      const availW = rect.width;
      const availH = rect.height;
      if (availW <= 0 || availH <= 0) return;
      const nextScale = Math.min(
        1,
        availW / STAGE_NATURAL_WIDTH,
        availH / STAGE_NATURAL_HEIGHT
      );
      setScale(Math.max(0.32, nextScale));
    };

    updateScale();
    const rafId = requestAnimationFrame(updateScale);
    const ro = new ResizeObserver(updateScale);
    ro.observe(stageEl);
    window.addEventListener("resize", updateScale);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("resize", updateScale);
    };
  }, [open, stageEl]);

  const focusGame = () => {
    window.setTimeout(() => {
      iframeRef.current?.focus();
    }, 50);
  };

  const handleRestart = () => {
    setReloadKey((k) => k + 1);
    focusGame();
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          onEscapeKeyDown={(e) => {
            // Preserve Escape for pausing inside PHASEBLITZ
            e.preventDefault();
          }}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92dvh] w-[calc(100vw-1.5rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[4px] border border-border/80 bg-card shadow-2xl focus:outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 sm:w-[calc(100vw-3rem)]"
        >
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/80 bg-surface-subtle/90 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[3px] border border-border bg-card text-cloud-amber">
                <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
                  PHASEBLITZ
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="truncate font-mono text-[11px] text-muted-foreground">
                  HTML5_Engine · 3 Stages · Live AWS Cloud Leaderboard
                </DialogPrimitive.Description>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRestart}
                className="h-8 gap-1.5 rounded-[2px] px-3 font-mono text-[11px]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Restart</span>
              </Button>

              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-[2px] px-3 font-mono text-[11px]"
              >
                <a
                  href="./projects/phaseblitz/index.html"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Standalone</span>
                </a>
              </Button>

              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 rounded-[2px] px-3 font-mono text-[11px]"
              >
                <a
                  href="https://maxgk10.itch.io/phaseblitz"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">itch.io</span>
                </a>
              </Button>

              <DialogPrimitive.Close asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close game modal"
                  className="h-8 w-8 rounded-[2px]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </Button>
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Scaled Game Stage */}
          <div className="flex flex-1 flex-col items-center justify-center bg-[#050505] p-3 sm:p-5">
            <div
              ref={setStageEl}
              onPointerDown={focusGame}
              className="relative flex h-[58dvh] max-h-[620px] w-full items-center justify-center overflow-hidden"
            >
              <div
                style={{
                  width: `${STAGE_NATURAL_WIDTH * scale}px`,
                  height: `${STAGE_NATURAL_HEIGHT * scale}px`,
                }}
                className="relative shrink-0 overflow-hidden"
              >
                <iframe
                  key={reloadKey}
                  ref={iframeRef}
                  src="./projects/phaseblitz/index.html"
                  title="PHASEBLITZ playable game"
                  onLoad={focusGame}
                  style={{
                    width: `${STAGE_NATURAL_WIDTH}px`,
                    height: `${STAGE_NATURAL_HEIGHT}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: "top left",
                  }}
                  className="border-0 bg-[#050505]"
                />
              </div>
            </div>
          </div>

          {/* Verified Controls & Engine Specs Footer */}
          <div className="flex flex-col gap-2.5 border-t border-border/80 bg-surface-subtle/90 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 font-mono text-[11px]">
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  A/D
                </kbd>{" "}
                or{" "}
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  ←/→
                </kbd>{" "}
                Move
              </span>
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  W/Space
                </kbd>{" "}
                Jump
              </span>
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  Shift
                </kbd>{" "}
                Dash
              </span>
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  S
                </kbd>{" "}
                Slam
              </span>
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  F
                </kbd>{" "}
                Shoot
              </span>
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  1-3/E
                </kbd>{" "}
                Power-Ups
              </span>
              <span>
                <kbd className="rounded border border-border bg-card px-1.5 py-0.5 text-foreground">
                  Esc
                </kbd>{" "}
                Pause
              </span>
            </div>

            <div className="shrink-0 font-mono text-[10px] text-muted-foreground/85">
              3 stages · 2 bosses · AWS Lambda + DynamoDB WR ghost
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
