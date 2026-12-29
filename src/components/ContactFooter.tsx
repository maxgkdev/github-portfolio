import { useRef, useState } from "react";
import { ArrowUp, ArrowUpRight, Check, Copy, Mail, RotateCcw } from "lucide-react";
import { Magnetic } from "@/components/Magnetic";
import { PROFILE } from "@/data/portfolio";

interface ContactFooterProps {
  onReplayIntro: () => void;
}

export function ContactFooter({ onReplayIntro }: ContactFooterProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const footerRef = useRef<HTMLElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const wm = wordmarkRef.current;
    if (!wm) return;
    const rect = wm.getBoundingClientRect();
    wm.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    wm.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2400);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <footer
      id="contact"
      ref={footerRef}
      onPointerMove={handlePointerMove}
      className="bg-tactile-grain relative overflow-hidden border-t border-white/10 bg-[#09090b] text-zinc-100"
    >
      {/* Subtle warm top rim light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-orange-500/45 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-0 h-[360px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(249,115,22,0.09),transparent_68%)] blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-5 pt-20 sm:px-8 sm:pt-28 lg:px-10">
        {/* Top Architectural CTA Band */}
        <div className="flex flex-col items-start justify-between gap-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500">
              Max González Koop · eu-south-2
            </p>

            <h2 className="font-display mt-5 text-3xl font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-5xl">
              Open to Cloud &amp; Backend roles{" "}
              <span className="font-serif text-[1.12em] font-normal italic tracking-normal text-zinc-300">
                in Madrid or remote.
              </span>
            </h2>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-zinc-400 sm:text-base">
              Happy to talk through the AWS migration, Terraform setup, or share a live
              walkthrough.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:flex-nowrap">
            <Magnetic strength={0.25}>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full bg-white px-5 text-sm font-medium text-zinc-950 shadow-sm transition-colors hover:bg-orange-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Copied Email</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 opacity-80" aria-hidden="true" />
                    <span>{PROFILE.email}</span>
                  </>
                )}
              </button>
            </Magnetic>

            <Magnetic strength={0.2}>
              <a
                href={`mailto:${PROFILE.email}`}
                className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.05] px-4 text-sm font-medium text-zinc-100 backdrop-blur-sm transition-colors hover:border-white/35 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <Mail className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                <span>Mail App</span>
              </a>
            </Magnetic>

            <Magnetic strength={0.2}>
              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-4 text-sm font-medium text-zinc-100 backdrop-blur-sm transition-colors hover:border-white/35 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <span>GitHub</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </a>
            </Magnetic>

            <Magnetic strength={0.2}>
              <a
                href={PROFILE.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-1 rounded-full border border-white/15 bg-white/[0.05] px-4 text-sm font-medium text-zinc-100 backdrop-blur-sm transition-colors hover:border-white/35 hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              </a>
            </Magnetic>
          </div>
        </div>

        {/* Mid-Band Tactile Debossed Wordmark with Specular Pointer Reveal */}
        <div
          ref={wordmarkRef}
          aria-hidden="true"
          className="relative mt-16 select-none overflow-hidden py-4 sm:mt-20 sm:py-6"
        >
          <p className="font-display whitespace-nowrap text-center text-[clamp(1.9rem,7.6vw,6.7rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em] text-white/[0.045]">
            {PROFILE.name}
          </p>
          <p className="debossed-wordmark-lit font-display pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 whitespace-nowrap text-center text-[clamp(1.9rem,7.6vw,6.7rem)] font-bold uppercase leading-[0.9] tracking-[-0.04em] text-white/[0.18]">
            {PROFILE.name}
          </p>
        </div>

        {/* Minimal Single-Row Colophon */}
        <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-white/10 py-6 font-mono text-[11px] text-zinc-500 sm:flex-row">
          <span>
            &copy; {PROFILE.year} {PROFILE.name} · {PROFILE.region}
          </span>

          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={onReplayIntro}
              className="inline-flex cursor-pointer items-center gap-1.5 transition-colors hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded-sm"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>Replay Intro</span>
            </button>

            <a
              href="#hero"
              className="inline-flex items-center gap-1 text-zinc-200 transition-colors hover:text-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded-sm"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
