import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type RGB = readonly [number, number, number];
type PaletteBand = Readonly<{ color: RGB; op: number }>;
type PaletteLayers = Readonly<{
  h: readonly PaletteBand[];
  v: readonly PaletteBand[];
}>;

const ARCHITECT_PALETTE: Record<"light" | "dark", PaletteLayers> = {
  light: {
    h: [
      { color: [217, 119, 6], op: 0.28 },
      { color: [2, 132, 199], op: 0.22 },
      { color: [82, 82, 91], op: 0.16 },
      { color: [217, 119, 6], op: 0.24 },
      { color: [2, 132, 199], op: 0.18 },
    ],
    v: [
      { color: [2, 132, 199], op: 0.22 },
      { color: [217, 119, 6], op: 0.28 },
      { color: [82, 82, 91], op: 0.15 },
      { color: [217, 119, 6], op: 0.24 },
      { color: [2, 132, 199], op: 0.2 },
    ],
  },
  dark: {
    h: [
      { color: [249, 115, 22], op: 0.42 },
      { color: [56, 189, 248], op: 0.24 },
      { color: [161, 161, 170], op: 0.16 },
      { color: [249, 115, 22], op: 0.36 },
      { color: [234, 88, 12], op: 0.28 },
    ],
    v: [
      { color: [234, 88, 12], op: 0.28 },
      { color: [249, 115, 22], op: 0.42 },
      { color: [161, 161, 170], op: 0.16 },
      { color: [249, 115, 22], op: 0.34 },
      { color: [56, 189, 248], op: 0.22 },
    ],
  },
};

function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function gaussian(x: number, s: number): number {
  return Math.exp(-(x * x) / (2 * s * s));
}

interface GridBeamBackgroundProps {
  className?: string;
  rows?: number;
  cols?: number;
  duration?: number;
  forceScheme?: "light" | "dark";
}

/**
 * Adapted from 21st.dev `cult-ui/grid-beam` (id 18024).
 * Renders architectural grid dividers with smooth light beams and intersection flares,
 * automatically synced to the active light/dark theme (or locked via `forceScheme`).
 */
export function GridBeamBackground({
  className,
  rows = 6,
  cols = 10,
  duration = 5.5,
  forceScheme,
}: GridBeamBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [scheme, setScheme] = useState<"light" | "dark">(() =>
    forceScheme
      ? forceScheme
      : typeof document !== "undefined" &&
          document.documentElement.classList.contains("dark")
        ? "dark"
        : "light"
  );

  // Sync with the document's `.dark` class toggled by ThemeToggle unless forceScheme is set
  useEffect(() => {
    if (forceScheme) return;
    const root = document.documentElement;
    const sync = () => {
      setScheme(root.classList.contains("dark") ? "dark" : "light");
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [forceScheme]);

  const effectiveScheme = forceScheme ?? scheme;
  const schemeRef = useRef(effectiveScheme);
  useEffect(() => {
    schemeRef.current = effectiveScheme;
  }, [effectiveScheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animId: number | null = null;
    let isVisible = true;
    const startTime = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rgba = (r: number, g: number, b: number, a: number) =>
      `rgba(${r},${g},${b},${Math.max(0, a).toFixed(4)})`;

    const draw = (now: number) => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      if (w < 10 || h < 10) {
        animId = requestAnimationFrame(draw);
        return;
      }

      const activeCols = w < 640 ? Math.max(4, Math.floor(cols * 0.5)) : cols;
      const activeRows = w < 640 ? Math.max(4, Math.floor(rows * 0.75)) : rows;
      const cellW = w / activeCols;
      const cellH = h / activeRows;

      const elapsed = (now - startTime) / 1000;
      const fade = smoothstep(Math.min(1, elapsed / 0.9));
      const breathe = 0.9 + 0.18 * Math.sin(elapsed * 1.1);
      const palette = ARCHITECT_PALETTE[schemeRef.current];

      // Subtle architectural grid lines
      ctx.strokeStyle =
        schemeRef.current === "dark"
          ? "rgba(255,255,255,0.045)"
          : "rgba(17,17,19,0.055)";
      ctx.lineWidth = 1;

      for (let r = 1; r < activeRows; r++) {
        const y = Math.round(r * cellH) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let c = 1; c < activeCols; c++) {
        const x = Math.round(c * cellW) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      // Horizontal traveling beams
      for (let r = 1; r < activeRows; r++) {
        const y = r * cellH;
        const pal = palette.h[r % palette.h.length];
        const [cr, cg, cb] = pal.color;
        const op = pal.op * fade;
        const speed = 1 + (r % 3) * 0.14;
        const offset = r * 0.23 + (r % 2) * 0.37;
        const t = ((elapsed * speed) / duration + offset) % 1;
        const x = t * w;

        const coreLen = cellW * 0.75 * breathe;
        const lineGrad = ctx.createLinearGradient(x - coreLen, y, x + coreLen, y);
        lineGrad.addColorStop(0, "transparent");
        lineGrad.addColorStop(0.2, rgba(cr, cg, cb, op * 0.45));
        lineGrad.addColorStop(0.5, rgba(cr, cg, cb, op));
        lineGrad.addColorStop(0.8, rgba(cr, cg, cb, op * 0.45));
        lineGrad.addColorStop(1, "transparent");

        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - coreLen, y);
        ctx.lineTo(x + coreLen, y);
        ctx.stroke();
      }

      // Vertical traveling beams
      for (let c = 1; c < activeCols; c++) {
        const x = c * cellW;
        const pal = palette.v[c % palette.v.length];
        const [cr, cg, cb] = pal.color;
        const op = pal.op * fade;
        const speed = 1 + (c % 3) * 0.11;
        const offset = c * 0.29 + (c % 2) * 0.41;
        const t = ((elapsed * speed) / (duration * 1.15) + offset) % 1;
        const y = t * h;

        const coreLen = cellH * 0.75 * breathe;
        const lineGrad = ctx.createLinearGradient(x, y - coreLen, x, y + coreLen);
        lineGrad.addColorStop(0, "transparent");
        lineGrad.addColorStop(0.2, rgba(cr, cg, cb, op * 0.45));
        lineGrad.addColorStop(0.5, rgba(cr, cg, cb, op));
        lineGrad.addColorStop(0.8, rgba(cr, cg, cb, op * 0.45));
        lineGrad.addColorStop(1, "transparent");

        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y - coreLen);
        ctx.lineTo(x, y + coreLen);
        ctx.stroke();
      }

      // Intersection glow points
      for (let r = 1; r < activeRows; r++) {
        for (let c = 1; c < activeCols; c++) {
          const ix = c * cellW;
          const iy = r * cellH;
          const ht = ((elapsed * (1 + (r % 3) * 0.14)) / duration + r * 0.23 + (r % 2) * 0.37) % 1;
          const vt = ((elapsed * (1 + (c % 3) * 0.11)) / (duration * 1.15) + c * 0.29 + (c % 2) * 0.41) % 1;
          const prox =
            gaussian((ht * w - ix) / cellW, 0.28) *
            gaussian((vt * h - iy) / cellH, 0.28);

          if (prox > 0.08) {
            const pH = palette.h[r % palette.h.length];
            const radius = 5 * Math.sqrt(prox);
            const fg = ctx.createRadialGradient(ix, iy, 0, ix, iy, radius);
            fg.addColorStop(0, rgba(pH.color[0], pH.color[1], pH.color[2], prox * 0.55 * fade));
            fg.addColorStop(1, "transparent");
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(ix, iy, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      if (isVisible) {
        animId = requestAnimationFrame(draw);
      } else {
        animId = null;
      }
    };

    const startLoop = () => {
      if (animId === null && isVisible) {
        animId = requestAnimationFrame(draw);
      }
    };

    const stopLoop = () => {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        isVisible = entry ? entry.isIntersecting : true;
        if (isVisible) {
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    startLoop();
    return () => {
      stopLoop();
      io.disconnect();
      ro.disconnect();
    };
  }, [rows, cols, duration]);

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_85%_75%_at_50%_30%,#000_45%,transparent_100%)]",
        className
      )}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
