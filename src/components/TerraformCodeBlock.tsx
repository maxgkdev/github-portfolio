import { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface TerraformCodeBlockProps {
  code: string;
  filename?: string;
}

function renderHighlightedLine(line: string) {
  const trimmed = line.trim();
  if (trimmed.startsWith("#")) {
    return <span className="text-zinc-500">{line}</span>;
  }

  // Highlight HCL keywords, strings, and attribute keys cleanly without external heavy highlighters
  const tokens = line.split(/("[^"]*")/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('"') && token.endsWith('"')) {
      return (
        <span key={idx} className="text-emerald-400">
          {token}
        </span>
      );
    }

    const parts = token.split(/\b(resource|attribute|jsonencode|Version|Statement|Action|Effect|Resource)\b/g);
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

export function TerraformCodeBlock({
  code,
  filename = "main.tf",
}: TerraformCodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.split("\n");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-code-bg text-code-fg shadow-xs">
      <div className="flex items-center justify-between border-b border-zinc-800/90 bg-zinc-900/80 px-4 py-2.5">
        <div className="flex items-center gap-2 font-mono text-xs text-zinc-300">
          <FileCode2 className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
          <span>{filename}</span>
          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
            HCL
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleCopy}
          className="h-7 gap-1.5 rounded-md px-2.5 font-mono text-[11px] text-zinc-300 hover:bg-zinc-800 hover:text-white"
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

      <div className="overflow-x-auto p-4 font-mono text-[12px] leading-6">
        <pre className="m-0">
          <code>
            {lines.map((line, index) => (
              <div key={index} className="table-row">
                <span className="table-cell select-none pr-4 text-right text-[11px] text-zinc-600">
                  {index + 1}
                </span>
                <span className="table-cell whitespace-pre">
                  {renderHighlightedLine(line)}
                </span>
              </div>
            ))}
          </code>
        </pre>
      </div>

      <div className="border-t border-zinc-800/90 bg-zinc-900/50 px-4 py-2.5 font-mono text-[11px] text-zinc-400">
        Scoped to single secret ARN · DynamoDB on-demand billing · Reproducible via{" "}
        <span className="text-zinc-200">terraform apply</span>
      </div>
    </div>
  );
}
