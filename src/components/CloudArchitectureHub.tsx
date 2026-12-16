import { forwardRef, useCallback, useEffect, useId, useRef, useState } from "react";
import {
  Cloud,
  Database,
  Globe,
  HardDrive,
  KeyRound,
  Lock,
  Server,
} from "lucide-react";
import { gsap, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

interface BeamProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  fromRef: React.RefObject<HTMLButtonElement | null>;
  toRef: React.RefObject<HTMLButtonElement | null>;
  curvature?: number;
  reverse?: boolean;
  delay?: number;
  duration?: number;
  startColor: string;
  stopColor: string;
  highlighted?: boolean;
}

/**
 * Adapted from 21st.dev `animated-beam-integration` (id 34961),
 * driven by GSAP for unified motion lifecycle and `prefers-reduced-motion` safety.
 */
function ServiceBeam({
  containerRef,
  fromRef,
  toRef,
  curvature = 0,
  reverse = false,
  delay = 0,
  duration = 3.2,
  startColor,
  stopColor,
  highlighted = false,
}: BeamProps) {
  const id = useId().replace(/:/g, "");
  const pathRef = useRef<SVGPathElement>(null);
  const [pathD, setPathD] = useState("");
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [coords, setCoords] = useState({ x1: 0, y1: 0, x2: 100, y2: 0 });

  const updatePath = useCallback(() => {
    if (!containerRef.current || !fromRef.current || !toRef.current) return;
    const cRect = containerRef.current.getBoundingClientRect();
    const aRect = fromRef.current.getBoundingClientRect();
    const bRect = toRef.current.getBoundingClientRect();

    const startX = aRect.left - cRect.left + aRect.width / 2;
    const startY = aRect.top - cRect.top + aRect.height / 2;
    const endX = bRect.left - cRect.left + bRect.width / 2;
    const endY = bRect.top - cRect.top + bRect.height / 2;
    const controlX = (startX + endX) / 2;
    const controlY = (startY + endY) / 2 - curvature;

    setSize({ width: cRect.width, height: cRect.height });
    setPathD(`M ${startX},${startY} Q ${controlX},${controlY} ${endX},${endY}`);
    setCoords({ x1: startX, y1: startY, x2: endX, y2: endY });
  }, [containerRef, fromRef, toRef, curvature]);

  useEffect(() => {
    updatePath();
    const ro = new ResizeObserver(updatePath);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", updatePath);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updatePath);
    };
  }, [updatePath, containerRef]);

  useGSAP(
    () => {
      if (!pathRef.current || !pathD) return;
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const total = pathRef.current!.getTotalLength();
        const dashLen = Math.max(36, total * 0.28);
        const gapLen = total + dashLen;

        gsap.set(pathRef.current, {
          strokeDasharray: `${dashLen} ${gapLen}`,
          strokeDashoffset: reverse ? -total : dashLen,
        });

        gsap.to(pathRef.current, {
          strokeDashoffset: reverse ? dashLen : -total,
          duration,
          delay,
          ease: "power1.inOut",
          repeat: -1,
          repeatDelay: 0.45,
        });
      });
    },
    { dependencies: [pathD, reverse, duration, delay], revertOnUpdate: true }
  );

  if (!pathD || size.width === 0) return null;

  return (
    <svg
      fill="none"
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${size.width} ${size.height}`}
      className="pointer-events-none absolute inset-0 z-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`beam-grad-${id}`}
          gradientUnits="userSpaceOnUse"
          x1={coords.x1}
          y1={coords.y1}
          x2={coords.x2}
          y2={coords.y2}
        >
          <stop offset="0%" stopColor={startColor} stopOpacity="0.15" />
          <stop offset="50%" stopColor={startColor} stopOpacity="0.95" />
          <stop offset="100%" stopColor={stopColor} stopOpacity="0.2" />
        </linearGradient>
      </defs>

      <path
        d={pathD}
        stroke="currentColor"
        strokeWidth={highlighted ? 1.75 : 1.25}
        strokeOpacity={highlighted ? 0.3 : 0.12}
        strokeLinecap="round"
        className="text-foreground transition-opacity duration-200"
      />

      <path
        ref={pathRef}
        d={pathD}
        stroke={`url(#beam-grad-${id})`}
        strokeWidth={highlighted ? 2.6 : 2}
        strokeLinecap="round"
      />
    </svg>
  );
}

interface HubNodeMeta {
  id: string;
  label: string;
  detail: string;
}

const HUB_NODES: Record<string, HubNodeMeta> = {
  cloudfront: {
    id: "cloudfront",
    label: "CloudFront",
    detail: "Global edge distribution serving static assets over HTTPS.",
  },
  apigw: {
    id: "apigw",
    label: "API Gateway",
    detail: "Managed REST endpoint handling routing and server-side CORS.",
  },
  cognito: {
    id: "cognito",
    label: "Cognito",
    detail: "JWT authentication isolating user and guest sessions.",
  },
  lambda: {
    id: "lambda",
    label: "AWS Lambda",
    detail: "Stateless Node.js compute orchestrated via Terraform and scoped IAM roles.",
  },
  dynamodb: {
    id: "dynamodb",
    label: "DynamoDB",
    detail: "On-demand NoSQL persistence partitioned by userId and recipeId.",
  },
  secrets: {
    id: "secrets",
    label: "Secrets Manager",
    detail: "Encrypted runtime secret storage with single-ARN IAM access.",
  },
  s3: {
    id: "s3",
    label: "Amazon S3",
    detail: "Private buckets for frontend hosting and media storage.",
  },
};

const NodeTile = forwardRef<
  HTMLButtonElement,
  {
    node: HubNodeMeta;
    icon: React.ReactNode;
    active: boolean;
    onSelect: (id: string) => void;
    center?: boolean;
  }
>(({ node, icon, active, onSelect, center = false }, ref) => (
  <button
    ref={ref}
    type="button"
    onMouseEnter={() => onSelect(node.id)}
    onFocus={() => onSelect(node.id)}
    onClick={() => onSelect(node.id)}
    aria-label={`${node.label}: ${node.detail}`}
    className={cn(
      "group relative z-10 flex flex-col items-center justify-center rounded-2xl border bg-card/95 text-center shadow-xs backdrop-blur-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      center
        ? "h-20 w-24 shrink-0 border-cloud-amber/50 px-2 shadow-md ring-4 ring-cloud-amber/10 sm:h-24 sm:w-28"
        : "h-14 w-[5.25rem] shrink-0 border-border/80 px-1.5 hover:-translate-y-0.5 hover:border-cloud-amber/60 sm:h-16 sm:w-24",
      active && !center && "border-cloud-amber/70 shadow-sm ring-2 ring-cloud-amber/15"
    )}
  >
    <span
      className={cn(
        "flex items-center justify-center text-foreground transition-colors",
        center ? "text-cloud-amber" : "text-muted-foreground group-hover:text-foreground",
        active && !center && "text-cloud-amber"
      )}
    >
      {icon}
    </span>
    <span
      className={cn(
        "mt-1 font-mono font-medium tracking-tight text-foreground",
        center ? "text-xs font-semibold" : "text-[10px] sm:text-[11px]"
      )}
    >
      {node.label}
    </span>
  </button>
));

NodeTile.displayName = "NodeTile";

export function CloudArchitectureHub() {
  const containerRef = useRef<HTMLDivElement>(null);
  const cloudfrontRef = useRef<HTMLButtonElement>(null);
  const apigwRef = useRef<HTMLButtonElement>(null);
  const cognitoRef = useRef<HTMLButtonElement>(null);
  const lambdaRef = useRef<HTMLButtonElement>(null);
  const dynamodbRef = useRef<HTMLButtonElement>(null);
  const secretsRef = useRef<HTMLButtonElement>(null);
  const s3Ref = useRef<HTMLButtonElement>(null);

  const [activeId, setActiveId] = useState<string>("lambda");
  const activeNode = HUB_NODES[activeId] ?? HUB_NODES.lambda;

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card/85 shadow-sm backdrop-blur-md">
      {/* Interactive Beam Stage */}
      <div
        ref={containerRef}
        className="relative flex min-h-[280px] w-full items-center justify-center px-4 py-7 sm:min-h-[320px] sm:px-7 sm:py-8"
      >
        <div className="relative z-10 flex w-full max-w-[420px] items-center justify-between gap-2">
          {/* Left Column: Edge & Auth */}
          <div className="flex flex-col items-center gap-4 sm:gap-5">
            <NodeTile
              ref={cloudfrontRef}
              node={HUB_NODES.cloudfront}
              icon={<Globe className="h-4 w-4" aria-hidden="true" />}
              active={activeId === "cloudfront"}
              onSelect={setActiveId}
            />
            <NodeTile
              ref={apigwRef}
              node={HUB_NODES.apigw}
              icon={<Cloud className="h-4 w-4" aria-hidden="true" />}
              active={activeId === "apigw"}
              onSelect={setActiveId}
            />
            <NodeTile
              ref={cognitoRef}
              node={HUB_NODES.cognito}
              icon={<Lock className="h-4 w-4" aria-hidden="true" />}
              active={activeId === "cognito"}
              onSelect={setActiveId}
            />
          </div>

          {/* Center Hub: Serverless Compute */}
          <div className="flex flex-col items-center">
            <NodeTile
              ref={lambdaRef}
              node={HUB_NODES.lambda}
              icon={<Server className="h-5 w-5" aria-hidden="true" />}
              active={activeId === "lambda"}
              onSelect={setActiveId}
              center
            />
          </div>

          {/* Right Column: Data & Secrets */}
          <div className="flex flex-col items-center gap-4 sm:gap-5">
            <NodeTile
              ref={secretsRef}
              node={HUB_NODES.secrets}
              icon={<KeyRound className="h-4 w-4" aria-hidden="true" />}
              active={activeId === "secrets"}
              onSelect={setActiveId}
            />
            <NodeTile
              ref={dynamodbRef}
              node={HUB_NODES.dynamodb}
              icon={<Database className="h-4 w-4" aria-hidden="true" />}
              active={activeId === "dynamodb"}
              onSelect={setActiveId}
            />
            <NodeTile
              ref={s3Ref}
              node={HUB_NODES.s3}
              icon={<HardDrive className="h-4 w-4" aria-hidden="true" />}
              active={activeId === "s3"}
              onSelect={setActiveId}
            />
          </div>
        </div>

        {/* Animated Beams into & out of AWS Lambda */}
        <ServiceBeam
          containerRef={containerRef}
          fromRef={cloudfrontRef}
          toRef={lambdaRef}
          curvature={-38}
          delay={0}
          duration={3.1}
          startColor="#0284c7"
          stopColor="#f59e0b"
          highlighted={activeId === "cloudfront" || activeId === "lambda"}
        />
        <ServiceBeam
          containerRef={containerRef}
          fromRef={apigwRef}
          toRef={lambdaRef}
          curvature={0}
          delay={0.6}
          duration={2.7}
          startColor="#0284c7"
          stopColor="#f59e0b"
          highlighted={activeId === "apigw" || activeId === "lambda"}
        />
        <ServiceBeam
          containerRef={containerRef}
          fromRef={cognitoRef}
          toRef={lambdaRef}
          curvature={38}
          delay={1.2}
          duration={3.3}
          startColor="#0284c7"
          stopColor="#f59e0b"
          highlighted={activeId === "cognito" || activeId === "lambda"}
        />
        <ServiceBeam
          containerRef={containerRef}
          fromRef={lambdaRef}
          toRef={secretsRef}
          curvature={-38}
          delay={0.4}
          duration={3.0}
          startColor="#f59e0b"
          stopColor="#059669"
          highlighted={activeId === "secrets" || activeId === "lambda"}
        />
        <ServiceBeam
          containerRef={containerRef}
          fromRef={lambdaRef}
          toRef={dynamodbRef}
          curvature={0}
          delay={0.95}
          duration={2.8}
          startColor="#f59e0b"
          stopColor="#0284c7"
          highlighted={activeId === "dynamodb" || activeId === "lambda"}
        />
        <ServiceBeam
          containerRef={containerRef}
          fromRef={lambdaRef}
          toRef={s3Ref}
          curvature={38}
          delay={1.5}
          duration={3.2}
          startColor="#f59e0b"
          stopColor="#0284c7"
          highlighted={activeId === "s3" || activeId === "lambda"}
        />
      </div>

      {/* Subtle Grounded Readout */}
      <div
        aria-live="polite"
        className="flex flex-col gap-1 border-t border-border/70 bg-surface-subtle/80 px-5 py-3.5"
      >
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs font-semibold text-foreground">
            {activeNode.label}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            AWS eu-south-2 · Terraform
          </span>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {activeNode.detail}
        </p>
      </div>
    </div>
  );
}
