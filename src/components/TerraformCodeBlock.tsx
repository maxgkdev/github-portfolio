import { useEffect, useRef, useState } from "react";
import { Check, Copy, FileCode2, Play, RotateCcw, Terminal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TERRAFORM_APPLY_STEPS } from "@/data/portfolio";
import { cn } from "@/lib/utils";

interface TerraformCodeBlockProps {
  code: string;
  filename?: string;
}

function renderHighlightedLine(line: string) {
  const trimmed = line.trim();
  if (trimmed.startsWith("#")) {
    return <span className="text-zinc-500">{line}</span>;
  }

  const tokens = line.split(/("[^"]*")/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('"') && token.endsWith('"')) {
      return (
        <span key={idx} className="text-emerald-400">
          {token}
        </span>
      );
    }

    const parts = token.split(
      /\b(resource|attribute|jsonencode|Version|Statement|Action|Effect|Resource)\b/g
    );
    return parts.map((part, pIdx) => {
      if (part === "resource" || part === "attribute") {
        return (
          <span key={`${idx}-${pIdx}`} className="text-amber-400">
            {part}
          </span>
        );
      }
      if (part === "jsonencode") {
        return (
          <span key={`${idx}-${pIdx}`} className="text-sky-400">
            {part}
          </span>
        );
      }
      if (
        part === "Version" ||
        part === "Statement" ||
        part === "Action" ||
        part === "Effect" ||
        part === "Resource"
      ) {
        return (
          <span key={`${idx}-${pIdx}`} className="text-zinc-200">
            {part}
          </span>
        );
      }
      return (
        <span key={`${idx}-${pIdx}`} className="text-zinc-300">
          {part}
        </span>
      );
    });
  });
}

type StepStatus = "creating" | "complete";

interface ApplyLogEntry {
  id: string;
  resource: string;
  status: StepStatus;
  duration: string;
}

export function TerraformCodeBlock({
  code,
  filename = "main.tf",
}: TerraformCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [applyState, setApplyState] = useState<"idle" | "running" | "done">("idle");
  const [applyLogs, setApplyLogs] = useState<ApplyLogEntry[]>([]);
  const [highlightLines, setHighlightLines] = useState<number[]>([]);
  const timerIdsRef = useRef<number[]>([]);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  const lines = code.split("\n");

  const clearTimers = () => {
    timerIdsRef.current.forEach((id) => window.clearTimeout(id));
    timerIdsRef.current = [];
  };

  useEffect(() => clearTimers, []);

  useEffect(() => {
    if (applyState === "running") {
      terminalEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [applyLogs, applyState]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleRunApply = () => {
    clearTimers();
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) {
      setApplyLogs(
        TERRAFORM_APPLY_STEPS.map((s) => ({
          id: s.id,
          resource: s.resource,
          status: "complete",
          duration: s.duration,
        }))
      );
      setHighlightLines([]);
      setApplyState("done");
      return;
    }

    setApplyState("running");
    setApplyLogs([]);
    setHighlightLines([]);

    let elapsed = 220;
    TERRAFORM_APPLY_STEPS.forEach((step, idx) => {
      const startId = window.setTimeout(() => {
        setHighlightLines(step.highlightLines ?? []);
        setApplyLogs((prev) => [
          ...prev,
          {
            id: step.id,
            resource: step.resource,
            status: "creating",
            duration: step.duration,
          },
        ]);
      }, elapsed);
      timerIdsRef.current.push(startId);

      const doneId = window.setTimeout(() => {
        setApplyLogs((prev) =>
          prev.map((entry) =>
            entry.id === step.id ? { ...entry, status: "complete" } : entry
          )
        );
        if (idx === TERRAFORM_APPLY_STEPS.length - 1) {
          setHighlightLines([]);
          setApplyState("done");
        }
      }, elapsed + 320);
      timerIdsRef.current.push(doneId);

      elapsed += 460;
    });
  };

  const handleReset = () => {
    clearTimers();
    setApplyState("idle");
    setApplyLogs([]);
    setHighlightLines([]);
  };

  return (
    <div className="overflow-hidden rounded-[4px] border border-zinc-800 bg-code-bg text-code-fg shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-900/80 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
          <FileCode2 className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>{filename}</span>
          <span className="rounded-[2px] bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
            HCL
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {applyState === "done" ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-7 gap-1.5 rounded-[2px] px-2.5 font-mono text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRunApply}
              disabled={applyState === "running"}
              className="h-7 gap-1.5 rounded-[2px] border border-amber-500/35 bg-amber-500/10 px-2.5 font-mono text-[11px] text-amber-300 hover:bg-amber-500/20 hover:text-amber-200 disabled:opacity-60"
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              {applyState === "running" ? "Applying..." : "Run terraform apply"}
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-7 gap-1.5 rounded-[2px] px-2.5 font-mono text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto p-4 font-mono text-[12px] leading-6">
        <pre className="m-0">
          <code>
            {lines.map((line, index) => {
              const lineNo = index + 1;
              const isHighlighted = highlightLines.includes(lineNo);
              return (
                <div
                  key={index}
                  className={cn(
                    "table-row transition-colors duration-200",
                    isHighlighted && "bg-amber-500/12"
                  )}
                >
                  <span
                    className={cn(
                      "table-cell select-none pr-4 text-right text-[11px]",
                      isHighlighted ? "text-amber-400" : "text-zinc-600"
                    )}
                  >
                    {lineNo}
                  </span>
                  <span className="table-cell whitespace-pre">
                    {renderHighlightedLine(line)}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>

      {/* Simulated terraform apply terminal drawer */}
      {applyState !== "idle" ? (
        <div
          aria-live="polite"
          className="border-t border-zinc-800 bg-zinc-950/90 px-4 py-3 font-mono text-[11px] leading-relaxed"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-zinc-400">
            <div className="flex items-center gap-2">
              <Terminal className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span className="text-zinc-200">$ terraform apply -auto-approve</span>
            </div>
            <span className="rounded-[2px] border border-zinc-700 px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.08em] text-zinc-400">
              Simulated apply
            </span>
          </div>
          <div className="mb-1.5 text-zinc-400">
            Plan: <span className="text-zinc-100">7 to add</span>, 0 to change, 0 to
            destroy.
          </div>

          <div className="max-h-40 space-y-1 overflow-y-auto">
            {applyLogs.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center gap-x-1.5">
                <span className="font-semibold text-zinc-100">{entry.resource}:</span>
                {entry.status === "creating" ? (
                  <span className="text-amber-400">Creating...</span>
                ) : (
                  <span className="text-emerald-400">
                    Creation complete after {entry.duration}
                  </span>
                )}
              </div>
            ))}
            {applyState === "done" ? (
              <div className="mt-2 border-t border-zinc-800/80 pt-2 font-semibold text-emerald-400">
                Apply complete! Resources: 7 added, 0 changed, 0 destroyed.
              </div>
            ) : null}
            <div ref={terminalEndRef} />
          </div>
        </div>
      ) : (
        <div className="border-t border-zinc-800/90 bg-zinc-900/50 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
          Scoped to single secret ARN · DynamoDB on-demand billing · Interactive{" "}
          <span className="text-zinc-200">terraform apply</span> simulation
        </div>
      )}
    </div>
  );
}
