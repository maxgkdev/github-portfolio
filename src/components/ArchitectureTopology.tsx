import { useState } from "react";
import { Shield, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { TOPOLOGY_NODES, type TopologyNode } from "@/data/portfolio";
import { cn } from "@/lib/utils";

const CATEGORY_LABEL: Record<TopologyNode["category"], string> = {
  client: "Client Layer",
  edge: "Edge & Routing",
  compute: "Serverless Compute",
  security: "Security & Secrets",
  storage: "Data & Object Storage",
  external: "External AI API",
};

export function ArchitectureTopology() {
  const [selectedId, setSelectedId] = useState<string>("lambda");

  const activeNode =
    TOPOLOGY_NODES.find((node) => node.id === selectedId) ?? TOPOLOGY_NODES[0];

  const isHighlightedEdge = (from: string, to: string) =>
    selectedId === from || selectedId === to;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="relative overflow-hidden rounded-xl border border-border/80 bg-card p-3 sm:p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="font-mono text-[11px] font-medium text-muted-foreground">
            Interactive Topology · Click any node to inspect IAM &amp; role
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-cloud-emerald">
            <span className="h-1.5 w-1.5 rounded-full bg-cloud-emerald" aria-hidden="true" />
            eu-south-2
          </span>
        </div>

        <svg
          viewBox="0 0 560 390"
          className="h-auto w-full select-none"
          role="img"
          aria-label="Interactive AWS Region eu-south-2 Serverless Architecture Diagram"
        >
          <defs>
            <marker
              id="arch-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" className="fill-muted-foreground/70" />
            </marker>
            <marker
              id="arch-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" className="fill-cloud-amber" />
            </marker>
          </defs>

          {/* AWS Region Boundary Box */}
          <rect
            x="216"
            y="18"
            width="334"
            height="298"
            rx="14"
            className="fill-surface-subtle/75 stroke-border"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
          <text
            x="230"
            y="36"
            fontSize="9.5"
            fontWeight="600"
            letterSpacing="0.03em"
            className="fill-muted-foreground font-mono"
          >
            AWS Region (eu-south-2)
          </text>

          {/* Static Edge Path: User -> Route 53 -> CloudFront -> S3 Web */}
          <line
            x1="82"
            y1="71"
            x2="100"
            y2="71"
            strokeWidth={isHighlightedEdge("client", "route53") ? 2 : 1.35}
            className={
              isHighlightedEdge("client", "route53")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/60"
            }
            markerEnd={
              isHighlightedEdge("client", "route53")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <line
            x1="168"
            y1="71"
            x2="184"
            y2="71"
            strokeWidth={isHighlightedEdge("route53", "cloudfront") ? 2 : 1.35}
            className={
              isHighlightedEdge("route53", "cloudfront")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/60"
            }
            markerEnd={
              isHighlightedEdge("route53", "cloudfront")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <line
            x1="258"
            y1="71"
            x2="307"
            y2="71"
            strokeWidth={isHighlightedEdge("cloudfront", "s3-web") ? 2 : 1.35}
            className={
              isHighlightedEdge("cloudfront", "s3-web")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/60"
            }
            markerEnd={
              isHighlightedEdge("cloudfront", "s3-web")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <text
            x="283"
            y="63"
            textAnchor="middle"
            fontSize="7.2"
            className="fill-muted-foreground font-mono"
          >
            Static PWA
          </text>

          {/* Animated REST API Path: Client -> API Gateway */}
          <path
            d="M 49 94 L 49 215 L 225 215"
            fill="none"
            strokeDasharray="4 4"
            strokeWidth={isHighlightedEdge("client", "apigw") ? 2 : 1.35}
            className={cn(
              "flow-path",
              isHighlightedEdge("client", "apigw")
                ? "stroke-cloud-amber"
                : "stroke-cloud-sky/80"
            )}
            markerEnd={
              isHighlightedEdge("client", "apigw")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <text
            x="136"
            y="207"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="500"
            className="fill-muted-foreground font-mono"
          >
            REST API (Cognito JWT)
          </text>

          {/* API Gateway -> Lambda */}
          <line
            x1="306"
            y1="215"
            x2="341"
            y2="215"
            strokeWidth={isHighlightedEdge("apigw", "lambda") ? 2 : 1.35}
            className={
              isHighlightedEdge("apigw", "lambda")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/65"
            }
            markerEnd={
              isHighlightedEdge("apigw", "lambda")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />

          {/* Lambda -> Secrets Manager */}
          <line
            x1="385"
            y1="192"
            x2="385"
            y2="159"
            strokeWidth={isHighlightedEdge("lambda", "secrets") ? 2 : 1.35}
            className={
              isHighlightedEdge("lambda", "secrets")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/65"
            }
            markerEnd={
              isHighlightedEdge("lambda", "secrets")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <text
            x="377"
            y="177"
            textAnchor="end"
            fontSize="7.2"
            className="fill-muted-foreground font-mono"
          >
            IAM Key Fetch
          </text>

          {/* Lambda -> DynamoDB */}
          <line
            x1="426"
            y1="215"
            x2="461"
            y2="215"
            strokeWidth={isHighlightedEdge("lambda", "dynamodb") ? 2 : 1.35}
            className={
              isHighlightedEdge("lambda", "dynamodb")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/65"
            }
            markerEnd={
              isHighlightedEdge("lambda", "dynamodb")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <text
            x="443"
            y="207"
            textAnchor="middle"
            fontSize="7.2"
            className="fill-muted-foreground font-mono"
          >
            JSON
          </text>

          {/* Lambda -> S3 Photo Storage */}
          <path
            d="M 402 238 L 402 279 L 461 279"
            fill="none"
            strokeWidth={isHighlightedEdge("lambda", "s3-photos") ? 2 : 1.35}
            className={
              isHighlightedEdge("lambda", "s3-photos")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/65"
            }
            markerEnd={
              isHighlightedEdge("lambda", "s3-photos")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />

          {/* Lambda -> Google Gemini API */}
          <line
            x1="385"
            y1="238"
            x2="385"
            y2="329"
            strokeWidth={isHighlightedEdge("lambda", "gemini") ? 2 : 1.35}
            className={
              isHighlightedEdge("lambda", "gemini")
                ? "stroke-cloud-amber"
                : "stroke-muted-foreground/65"
            }
            markerEnd={
              isHighlightedEdge("lambda", "gemini")
                ? "url(#arch-arrow-active)"
                : "url(#arch-arrow)"
            }
          />
          <text
            x="377"
            y="302"
            textAnchor="end"
            fontSize="7.2"
            className="fill-muted-foreground font-mono"
          >
            OCR &amp; Extraction
          </text>

          {/* Interactive Service Nodes */}
          {TOPOLOGY_NODES.map((node) => {
            const isSelected = node.id === selectedId;
            const isCompute = node.category === "compute";
            const isExternal = node.category === "external";

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${node.label} (${node.sublabel}) — inspect architecture role`}
                onClick={() => setSelectedId(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  width={node.width}
                  height={node.height}
                  rx={isExternal ? 21 : 9}
                  strokeWidth={isSelected ? 2 : 1.25}
                  className={cn(
                    "transition-colors duration-150",
                    isCompute
                      ? isSelected
                        ? "fill-primary stroke-cloud-amber"
                        : "fill-primary stroke-primary"
                      : isSelected
                        ? "fill-card stroke-cloud-amber"
                        : "fill-card stroke-border hover:stroke-foreground/50"
                  )}
                />
                <text
                  x={node.width / 2}
                  y={node.height / 2 - 2}
                  textAnchor="middle"
                  fontSize="8.8"
                  fontWeight="600"
                  className={isCompute ? "fill-primary-foreground" : "fill-foreground"}
                >
                  {node.label}
                </text>
                <text
                  x={node.width / 2}
                  y={node.height / 2 + 10}
                  textAnchor="middle"
                  fontSize="7.2"
                  className={
                    isCompute
                      ? "fill-primary-foreground/75 font-mono"
                      : "fill-muted-foreground font-mono"
                  }
                >
                  {node.sublabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Interactive Node Inspector Readout */}
      <div
        aria-live="polite"
        className="rounded-xl border border-border/80 bg-card px-4 py-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Info className="h-3.5 w-3.5 shrink-0 text-cloud-amber" aria-hidden="true" />
            <span className="text-sm font-semibold text-foreground">
              {activeNode.label}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              ({activeNode.sublabel})
            </span>
          </div>
          <Badge variant="secondary" className="font-mono text-[11px] font-normal">
            {CATEGORY_LABEL[activeNode.category]}
          </Badge>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          {activeNode.role}
        </p>

        <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-surface-subtle px-3 py-2 text-xs text-foreground">
          <Shield
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cloud-emerald"
            aria-hidden="true"
          />
          <span>{activeNode.securityNote}</span>
        </div>
      </div>
    </div>
  );
}
