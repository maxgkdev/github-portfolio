import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  Info,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  WifiOff,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  TOPOLOGY_NODES,
  TRACE_SCENARIOS,
  type TopologyNode,
  type TraceScenario,
  type TraceStep,
} from "@/data/portfolio";
import { cn } from "@/lib/utils";

const CATEGORY_LABEL: Record<TopologyNode["category"], string> = {
  client: "Client Layer",
  edge: "Edge & Routing",
  compute: "Serverless Compute",
  security: "Security & Secrets",
  storage: "Data & Object Storage",
  external: "External AI API",
};

interface EdgeDef {
  id: string;
  from: string;
  to: string;
  d: string;
  dashed?: boolean;
  label?: {
    x: number;
    y: number;
    text: string;
    anchor?: "start" | "middle" | "end";
  };
}

const TOPOLOGY_EDGES: EdgeDef[] = [
  {
    id: "edge-client-route53",
    from: "client",
    to: "route53",
    d: "M 82 71 L 100 71",
  },
  {
    id: "edge-route53-cloudfront",
    from: "route53",
    to: "cloudfront",
    d: "M 168 71 L 184 71",
  },
  {
    id: "edge-cloudfront-s3-web",
    from: "cloudfront",
    to: "s3-web",
    d: "M 258 71 L 307 71",
    label: { x: 283, y: 63, text: "Static PWA", anchor: "middle" },
  },
  {
    id: "edge-client-apigw",
    from: "client",
    to: "apigw",
    d: "M 49 94 L 49 215 L 225 215",
    dashed: true,
    label: { x: 136, y: 207, text: "REST API (Cognito JWT)", anchor: "middle" },
  },
  {
    id: "edge-apigw-lambda",
    from: "apigw",
    to: "lambda",
    d: "M 306 215 L 341 215",
  },
  {
    id: "edge-lambda-secrets",
    from: "lambda",
    to: "secrets",
    d: "M 385 192 L 385 159",
    label: { x: 377, y: 177, text: "IAM Key Fetch", anchor: "end" },
  },
  {
    id: "edge-lambda-dynamodb",
    from: "lambda",
    to: "dynamodb",
    d: "M 426 215 L 461 215",
    label: { x: 443, y: 207, text: "JSON", anchor: "middle" },
  },
  {
    id: "edge-lambda-s3-photos",
    from: "lambda",
    to: "s3-photos",
    d: "M 402 238 L 402 279 L 461 279",
  },
  {
    id: "edge-lambda-gemini",
    from: "lambda",
    to: "gemini",
    d: "M 385 238 L 385 329",
    label: { x: 377, y: 302, text: "OCR & Extraction", anchor: "end" },
  },
];

const SCENARIO_ICON: Record<TraceScenario["id"], React.ReactNode> = {
  extract: <Zap className="h-3 w-3 shrink-0" aria-hidden="true" />,
  static: <Activity className="h-3 w-3 shrink-0" aria-hidden="true" />,
  unauth: <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />,
  offline: <WifiOff className="h-3 w-3 shrink-0" aria-hidden="true" />,
};

export function ArchitectureTopology() {
  const [selectedId, setSelectedId] = useState<string>("lambda");
  const [mode, setMode] = useState<"inspect" | "trace">("inspect");
  const [activeScenarioId, setActiveScenarioId] = useState<TraceScenario["id"] | null>(null);
  const [completedSteps, setCompletedSteps] = useState<TraceStep[]>([]);
  const [activeEdgeId, setActiveEdgeId] = useState<string | null>(null);
  const [activeEdgeTone, setActiveEdgeTone] = useState<"ok" | "hit" | "blocked">("ok");
  const [traceNodes, setTraceNodes] = useState<Record<string, "ok" | "hit" | "blocked">>({});
  const [isRunning, setIsRunning] = useState(false);
  const [packetPos, setPacketPos] = useState<{
    x: number;
    y: number;
    tone: "ok" | "hit" | "blocked";
  } | null>(null);

  const pathRefs = useRef<Record<string, SVGPathElement | null>>({});
  const rafRef = useRef<number | null>(null);
  const timeoutRefs = useRef<number[]>([]);
  const runTokenRef = useRef(0);

  const activeNode =
    TOPOLOGY_NODES.find((node) => node.id === selectedId) ?? TOPOLOGY_NODES[0];
  const activeScenario =
    TRACE_SCENARIOS.find((s) => s.id === activeScenarioId) ?? null;

  const cancelAnimation = useCallback(() => {
    runTokenRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    timeoutRefs.current.forEach((id) => window.clearTimeout(id));
    timeoutRefs.current = [];
    setPacketPos(null);
    setActiveEdgeId(null);
    setIsRunning(false);
  }, []);

  useEffect(() => cancelAnimation, [cancelAnimation]);

  const animateAlongPath = useCallback(
    (
      pathEl: SVGPathElement,
      durationMs: number,
      tone: "ok" | "hit" | "blocked",
      token: number
    ) =>
      new Promise<void>((resolve) => {
        const totalLen = pathEl.getTotalLength();
        const start = performance.now();

        const tick = (now: number) => {
          if (runTokenRef.current !== token) {
            resolve();
            return;
          }
          const t = Math.min(1, (now - start) / durationMs);
          // Smooth cubic ease in-out
          const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
          const pt = pathEl.getPointAtLength(totalLen * eased);
          setPacketPos({ x: pt.x, y: pt.y, tone });

          if (t < 1) {
            rafRef.current = requestAnimationFrame(tick);
          } else {
            rafRef.current = null;
            resolve();
          }
        };

        rafRef.current = requestAnimationFrame(tick);
      }),
    []
  );

  const waitMs = useCallback(
    (ms: number, token: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(() => {
          if (runTokenRef.current === token) resolve();
          else resolve();
        }, ms);
        timeoutRefs.current.push(id);
      }),
    []
  );

  const runScenario = useCallback(
    async (scenario: TraceScenario) => {
      cancelAnimation();
      const token = runTokenRef.current;
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      setMode("trace");
      setActiveScenarioId(scenario.id);
      setCompletedSteps([]);
      setTraceNodes({ [scenario.steps[0].from]: scenario.outcomeTone });
      setIsRunning(true);

      for (const step of scenario.steps) {
        if (runTokenRef.current !== token) return;

        setActiveEdgeTone(step.status);
        setActiveEdgeId(step.edgeId);

        if (step.edgeId) {
          const pathEl = pathRefs.current[step.edgeId];
          if (pathEl && !reducedMotion) {
            await animateAlongPath(
              pathEl,
              step.id === "ext-4" ? 680 : 480,
              step.status,
              token
            );
          } else {
            await waitMs(reducedMotion ? 160 : 320, token);
          }
        } else {
          // Local Service Worker hop (client -> client)
          const clientNode = TOPOLOGY_NODES.find((n) => n.id === "client");
          if (clientNode) {
            setPacketPos({
              x: clientNode.x + clientNode.width / 2,
              y: clientNode.y + clientNode.height / 2,
              tone: step.status,
            });
          }
          await waitMs(reducedMotion ? 180 : 460, token);
        }

        if (runTokenRef.current !== token) return;

        setCompletedSteps((prev) => [...prev, step]);
        setTraceNodes((prev) => ({
          ...prev,
          [step.from]: prev[step.from] ?? step.status,
          [step.to]: step.status,
        }));
        setSelectedId(step.to);
        await waitMs(reducedMotion ? 100 : 180, token);
      }

      if (runTokenRef.current === token) {
        setPacketPos(null);
        setActiveEdgeId(null);
        setIsRunning(false);
      }
    },
    [animateAlongPath, cancelAnimation, waitMs]
  );

  const handleNodeSelect = (nodeId: string) => {
    setSelectedId(nodeId);
    setMode("inspect");
  };

  const handleResetInspect = () => {
    cancelAnimation();
    setMode("inspect");
    setActiveScenarioId(null);
    setTraceNodes({});
    setCompletedSteps([]);
  };

  const isInspectHighlightedEdge = (from: string, to: string) =>
    mode === "inspect" && (selectedId === from || selectedId === to);

  const completedEdgeStatus = (edgeId: string): "ok" | "hit" | "blocked" | null => {
    if (mode !== "trace") return null;
    if (activeEdgeId === edgeId) return activeEdgeTone;
    const match = completedSteps.find((s) => s.edgeId === edgeId);
    return match ? match.status : null;
  };

  const blockedNodeId =
    mode === "trace" && activeScenario?.outcomeTone === "blocked" && completedSteps.length > 0
      ? completedSteps[completedSteps.length - 1].to
      : null;

  return (
    <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
      <div className="relative overflow-hidden rounded-[4px] border border-border/80 bg-card p-3 sm:p-5 lg:col-span-7">
        {/* Request Trace Simulator Control Bar */}
        <div className="mb-3 flex flex-col gap-2 border-b border-border/60 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-muted-foreground">
                {mode === "trace" && activeScenario
                  ? `Tracing ${activeScenario.endpoint}`
                  : "Interactive Topology · Run a request trace or click any node"}
              </span>
              <span className="rounded-[2px] border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted-foreground">
                Simulated trace
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-cloud-emerald">
              <span
                className="h-1.5 w-1.5 rounded-full bg-cloud-emerald"
                aria-hidden="true"
              />
              eu-south-2
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TRACE_SCENARIOS.map((scenario) => {
              const isSelected = activeScenarioId === scenario.id && mode === "trace";
              return (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => runScenario(scenario)}
                  className={cn(
                    "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? scenario.outcomeTone === "blocked"
                        ? "border-destructive/70 bg-destructive/10 text-destructive"
                        : scenario.outcomeTone === "hit"
                          ? "border-cloud-emerald/70 bg-cloud-emerald/10 text-cloud-emerald"
                          : "border-cloud-amber/70 bg-cloud-amber/12 text-foreground"
                      : "border-border/80 bg-surface-subtle/70 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {SCENARIO_ICON[scenario.id]}
                  <span>{scenario.shortLabel}</span>
                </button>
              );
            })}

            {mode === "trace" && activeScenario ? (
              <div className="ml-auto flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => runScenario(activeScenario)}
                  disabled={isRunning}
                  aria-label="Replay request trace"
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border/80 bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Replay</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetInspect}
                  aria-label="Reset to node inspector"
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border/80 bg-card px-2.5 py-1 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span className="hidden sm:inline">Inspect</span>
                </button>
              </div>
            ) : null}
          </div>
        </div>

        <svg
          viewBox="0 0 560 390"
          className="h-auto w-full select-none"
          role="group"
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
            <marker
              id="arch-arrow-hit"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" className="fill-cloud-emerald" />
            </marker>
            <marker
              id="arch-arrow-blocked"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 8 5 L 0 9 z" className="fill-destructive" />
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

          {/* All Topology Edges rendered uniformly as SVG <path> */}
          {TOPOLOGY_EDGES.map((edge) => {
            const traceTone = completedEdgeStatus(edge.id);
            const inspectHighlight = isInspectHighlightedEdge(edge.from, edge.to);
            const isHighlighted = traceTone !== null || inspectHighlight;

            const strokeClass =
              traceTone === "blocked"
                ? "stroke-destructive"
                : traceTone === "hit"
                  ? "stroke-cloud-emerald"
                  : traceTone === "ok" || inspectHighlight
                    ? "stroke-cloud-amber"
                    : edge.dashed
                      ? "stroke-cloud-sky/80"
                      : "stroke-muted-foreground/60";

            const markerId =
              traceTone === "blocked"
                ? "url(#arch-arrow-blocked)"
                : traceTone === "hit"
                  ? "url(#arch-arrow-hit)"
                  : traceTone === "ok" || inspectHighlight
                    ? "url(#arch-arrow-active)"
                    : "url(#arch-arrow)";

            return (
              <g key={edge.id}>
                <path
                  id={edge.id}
                  ref={(el) => {
                    pathRefs.current[edge.id] = el;
                  }}
                  d={edge.d}
                  fill="none"
                  strokeDasharray={edge.dashed ? "4 4" : undefined}
                  strokeWidth={isHighlighted ? 2.25 : 1.35}
                  className={cn(
                    "transition-colors duration-200",
                    edge.dashed && mode === "inspect" && "flow-path",
                    strokeClass
                  )}
                  markerEnd={markerId}
                />
                {edge.label ? (
                  <text
                    x={edge.label.x}
                    y={edge.label.y}
                    textAnchor={edge.label.anchor ?? "middle"}
                    fontSize="7.2"
                    fontWeight="500"
                    className="fill-muted-foreground font-mono"
                  >
                    {edge.label.text}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Interactive Service Nodes */}
          {TOPOLOGY_NODES.map((node) => {
            const isSelected = mode === "inspect" && node.id === selectedId;
            const traceTone = mode === "trace" ? traceNodes[node.id] : undefined;
            const isCompute = node.category === "compute";
            const isExternal = node.category === "external";
            const isDimmed =
              mode === "trace" && activeScenario !== null && !traceTone;

            const rectClass =
              traceTone === "blocked"
                ? "fill-card stroke-destructive"
                : traceTone === "hit"
                  ? isCompute
                    ? "fill-primary stroke-cloud-emerald"
                    : "fill-card stroke-cloud-emerald"
                  : traceTone === "ok"
                    ? isCompute
                      ? "fill-primary stroke-cloud-amber"
                      : "fill-card stroke-cloud-amber"
                    : isCompute
                      ? isSelected
                        ? "fill-primary stroke-cloud-amber"
                        : "fill-primary stroke-primary"
                      : isSelected
                        ? "fill-card stroke-cloud-amber"
                        : "fill-card stroke-border hover:stroke-foreground/50";

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${node.label} (${node.sublabel}) — inspect architecture role`}
                onClick={() => handleNodeSelect(node.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleNodeSelect(node.id);
                  }
                }}
                className={cn(
                  "cursor-pointer transition-opacity duration-200 focus:outline-none focus-visible:[&>rect:first-of-type]:stroke-ring focus-visible:[&>rect:first-of-type]:stroke-[2.5]",
                  isDimmed ? "opacity-45 hover:opacity-100" : "opacity-100"
                )}
              >
                <rect
                  width={node.width}
                  height={node.height}
                  rx={isExternal ? 21 : 9}
                  strokeWidth={isSelected || traceTone ? 2 : 1.25}
                  className={cn("transition-colors duration-150", rectClass)}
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

                {blockedNodeId === node.id ? (
                  <g transform={`translate(${node.width - 24}, -10)`}>
                    <rect
                      width="30"
                      height="15"
                      rx="7.5"
                      className="fill-destructive"
                    />
                    <text
                      x="15"
                      y="10.2"
                      textAnchor="middle"
                      fontSize="7.4"
                      fontWeight="700"
                      className="fill-destructive-foreground font-mono"
                    >
                      401
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })}

          {/* Animated Glowing Packet Dot */}
          {packetPos ? (
            <g className="pointer-events-none">
              <circle
                cx={packetPos.x}
                cy={packetPos.y}
                r="10"
                className={cn(
                  "opacity-25",
                  packetPos.tone === "blocked"
                    ? "fill-destructive"
                    : packetPos.tone === "hit"
                      ? "fill-cloud-emerald"
                      : "fill-cloud-amber"
                )}
              />
              <circle
                cx={packetPos.x}
                cy={packetPos.y}
                r="4.5"
                className={cn(
                  "stroke-card",
                  packetPos.tone === "blocked"
                    ? "fill-destructive"
                    : packetPos.tone === "hit"
                      ? "fill-cloud-emerald"
                      : "fill-cloud-amber"
                )}
                strokeWidth="1.5"
              />
            </g>
          ) : null}
        </svg>
      </div>

      {/* Right Panel: Node Inspector OR Live Execution Trace Stream */}
      <div className="min-w-0 lg:col-span-5">
      {mode === "trace" && activeScenario ? (
        <div
          aria-live="polite"
          className="overflow-hidden rounded-[4px] border border-zinc-800 bg-code-bg text-code-fg shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-900/80 px-4 py-2.5 font-mono text-[11px]">
            <div className="flex items-center gap-2 text-zinc-200">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  isRunning
                    ? "animate-pulse bg-amber-400"
                    : activeScenario.outcomeTone === "blocked"
                      ? "bg-red-500"
                      : activeScenario.outcomeTone === "hit"
                        ? "bg-emerald-400"
                        : "bg-amber-400"
                )}
                aria-hidden="true"
              />
              <span className="font-semibold">{activeScenario.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                  activeScenario.outcomeTone === "blocked"
                    ? "bg-red-500/20 text-red-300"
                    : activeScenario.outcomeTone === "hit"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                )}
              >
                {isRunning ? "TRACING..." : activeScenario.outcomeLabel}
              </span>
              <span className="text-zinc-400">
                {completedSteps.reduce((acc, s) => acc + s.latencyMs, 0)}ms
              </span>
            </div>
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto px-4 py-3 font-mono text-[11px] leading-relaxed">
            {completedSteps.map((step) => {
              const barPct = Math.max(
                6,
                Math.min(
                  100,
                  Math.round(
                    (step.latencyMs / Math.max(1, activeScenario.totalMs)) * 100
                  )
                )
              );
              return (
                <div
                  key={step.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-md bg-zinc-900/50 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2">
                      <span
                        className={cn(
                          "font-semibold",
                          step.status === "blocked"
                            ? "text-red-400"
                            : step.status === "hit"
                              ? "text-emerald-400"
                              : "text-amber-400"
                        )}
                      >
                        [{step.label}]
                      </span>
                      <span className="break-all text-zinc-300">{step.log}</span>
                    </div>
                    <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-800">
                      <div
                        style={{ width: `${barPct}%` }}
                        className={cn(
                          "h-full rounded-full transition-all duration-300",
                          step.status === "blocked"
                            ? "bg-red-500"
                            : step.status === "hit"
                              ? "bg-emerald-400"
                              : "bg-amber-400"
                        )}
                      />
                    </div>
                  </div>
                  <span className="shrink-0 text-right text-zinc-400">
                    {step.latencyMs}ms
                  </span>
                </div>
              );
            })}
            {completedSteps.length === 0 ? (
              <div className="text-zinc-500">Dispatching request packet...</div>
            ) : null}
          </div>

          {!isRunning ? (
            <div className="border-t border-zinc-800/90 bg-zinc-900/50 px-4 py-2.5 text-xs leading-relaxed text-zinc-300">
              {activeScenario.summary}
            </div>
          ) : null}
        </div>
      ) : (
        <div
          aria-live="polite"
          className="rounded-[4px] border border-border/80 bg-card px-5 py-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Info
                className="h-3.5 w-3.5 shrink-0 text-cloud-amber"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-foreground">
                {activeNode.label}
              </span>
              <span className="font-mono text-xs text-muted-foreground">
                ({activeNode.sublabel})
              </span>
            </div>
            <Badge variant="secondary" className="rounded-[2px] font-mono text-[11px] font-normal">
              {CATEGORY_LABEL[activeNode.category]}
            </Badge>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {activeNode.role}
          </p>

          <div className="mt-4 flex items-start gap-2.5 rounded-[4px] bg-surface-subtle px-3.5 py-3 text-xs leading-relaxed text-foreground">
            <Shield
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cloud-emerald"
              aria-hidden="true"
            />
            <span>{activeNode.securityNote}</span>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
