export interface NavItem {
  label: string;
  href: string;
}

export interface TopologyNode {
  id: string;
  label: string;
  sublabel: string;
  category: "edge" | "compute" | "security" | "storage" | "external" | "client";
  x: number;
  y: number;
  width: number;
  height: number;
  inAwsRegion: boolean;
  role: string;
  securityNote: string;
}

export interface ArchitectureLayer {
  id: string;
  index: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  metric: string;
  description: string;
  services: string[];
  guarantee: string;
  accent: "sky" | "amber" | "orange" | "emerald";
}

export interface WellArchitectedPillar {
  pillar: string;
  focus: string;
  implementation: string;
}

export interface CloudLab {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  highlights: string[];
  tags: string[];
  repoUrl: string;
}

export interface MigrationDelta {
  area: string;
  before: string;
  after: string;
}

export interface DomainCapability {
  id: string;
  index: string;
  title: string;
  tagline: string;
  summary: string;
  principle: string;
  accent: "sky" | "emerald" | "amber" | "orange";
  pills: { name: string; role: string }[];
}

export interface TraceStep {
  id: string;
  from: string;
  to: string;
  edgeId: string | null;
  label: string;
  log: string;
  latencyMs: number;
  status: "ok" | "hit" | "blocked";
}

export interface TraceScenario {
  id: "extract" | "static" | "unauth" | "offline";
  shortLabel: string;
  title: string;
  endpoint: string;
  outcomeLabel: string;
  outcomeTone: "ok" | "hit" | "blocked";
  totalMs: number;
  summary: string;
  steps: TraceStep[];
}

export interface TerraformApplyStep {
  id: string;
  resource: string;
  action: string;
  duration: string;
  highlightLines?: number[];
}

export interface BackgroundProject {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  tags: string[];
  ctaLabel: string;
  href: string;
  secondaryCtaLabel?: string;
  secondaryHref?: string;
  isInternalPlayable?: boolean;
}

export const PROFILE = {
  name: "Max González Koop",
  role: "Cloud Solutions Architect",
  subtitle:
    "I design serverless AWS infrastructure provisioned with Terraform — shaped by years of writing game physics engines, state machines, and Node.js/C++ systems from scratch.",
  email: "maxgonzalezkoop@gmail.com",
  githubUrl: "https://github.com/maxgkdev",
  linkedinUrl: "https://linkedin.com/in/max-gonzalez-koop-64b515263/",
  region: "eu-south-2",
  year: 2026,
} as const;

export const NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: "#hero" },
  { label: "Architecture", href: "#architecture" },
  { label: "Case Study", href: "#featured" },
  { label: "Labs", href: "#labs" },
  { label: "Systems", href: "#history" },
  { label: "Stack", href: "#skills" },
];

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: "edge",
    index: "01",
    shortLabel: "Edge",
    title: "Edge & Global Delivery",
    subtitle: "DNS, TLS termination & private static origin",
    metric: "TLS 1.3 · 16ms",
    description:
      "Global CloudFront edge PoPs terminate TLS 1.3 and cache compiled PWA bundles in front of a private S3 origin accessed exclusively via Origin Access Control.",
    services: ["CloudFront CDN", "TLS 1.3", "OAC", "S3 Web Origin"],
    guarantee: "Zero public bucket exposure with edge-cached static delivery.",
    accent: "sky",
  },
  {
    id: "ingress",
    index: "02",
    shortLabel: "Ingress",
    title: "Identity & Zero-Trust Ingress",
    subtitle: "JWT authorization & managed CORS boundary",
    metric: "401 At Edge",
    description:
      "API Gateway validates Cognito JWT tokens before a single line of backend compute executes. Invalid or tampered requests are rejected right at ingress with zero downstream cost.",
    services: ["AWS Cognito", "JWT Authorizer", "API Gateway", "CORS Proxy"],
    guarantee: "Unauthorized callers never invoke Lambda, Secrets Manager, or AI APIs.",
    accent: "amber",
  },
  {
    id: "compute",
    index: "03",
    shortLabel: "Compute",
    title: "Ephemeral Compute & Secrets",
    subtitle: "Stateless Node.js execution with runtime credentials",
    metric: "Single-ARN IAM",
    description:
      "Event-driven Lambda functions scrape URLs and call the external Gemini API server-side. Credentials live encrypted in Secrets Manager and are fetched under a scoped single-ARN policy.",
    services: ["AWS Lambda", "Secrets Manager", "IAM Policy", "Gemini API"],
    guarantee: "Zero secrets shipped in the client bundle or committed to Git.",
    accent: "orange",
  },
  {
    id: "data",
    index: "04",
    shortLabel: "Data",
    title: "Partitioned Data & IaC",
    subtitle: "Multi-tenant NoSQL, private media & repeatable Terraform",
    metric: "Zero Idle Cost",
    description:
      "On-demand DynamoDB tables partition records by userId + recipeId alongside private S3 photo storage. Every IAM rule, table, API route, and CDN policy deploys cleanly via Terraform HCL.",
    services: ["DynamoDB", "Private S3", "Terraform HCL", "PAY_PER_REQUEST"],
    guarantee: "Strict tenant isolation paired with reproducible, near-zero idle spend.",
    accent: "emerald",
  },
];

export const FEATURED_PROJECT = {
  eyebrow: "Serverless PWA Migration · Supabase & Netlify to AWS",
  title: "Recipe Keeper & AI Extractor",
  summary:
    "Moved an AI recipe PWA off Supabase and Netlify onto a serverless AWS stack in eu-south-2 — moving URL scraping server-side to bypass browser CORS, isolating Gemini API keys inside Secrets Manager, and provisioning every resource in Terraform.",
  liveDemoUrl: "https://d2tjksce0qbw7r.cloudfront.net/",
  sourceCodeUrl: "https://github.com/maxgkdev/recipe-keeper-aws-serverless",
  demoCredentials: "guest@recipekeeper.com / HireMe2026!",
  regionLabel: "AWS eu-south-2 (Spain)",
  migrationDeltas: [
    {
      area: "CORS & Scraping",
      before: "Browser fetch blocked by food-blog CORS headers.",
      after: "Server-side Node.js Lambda scraper behind API Gateway.",
    },
    {
      area: "Secret Hygiene",
      before: "API keys exposed inside client/env configuration.",
      after: "Encrypted Secrets Manager vault with single-ARN IAM.",
    },
    {
      area: "Provisioning & Cost",
      before: "Manual Supabase and Netlify console configuration.",
      after: "Declarative Terraform HCL on PAY_PER_REQUEST (~$0 idle).",
    },
  ] as MigrationDelta[],
  tags: [
    "AWS Serverless",
    "Terraform",
    "Lambda",
    "API Gateway",
    "DynamoDB",
    "Cognito",
    "Secrets Manager",
    "CloudFront",
  ],
  wellArchitected: [
    {
      pillar: "Security",
      focus: "Least-Privilege & Tenant Isolation",
      implementation:
        "Zero secrets in the client bundle. Cognito JWTs authenticate API Gateway calls while Lambda retrieves the Gemini API key at runtime via a single-ARN Secrets Manager policy.",
    },
    {
      pillar: "Reliability",
      focus: "Managed Serverless Resilience",
      implementation:
        "Stateless Node.js Lambda compute paired with managed DynamoDB and S3 removes single-server failure points and supports offline reads via Service Worker caching.",
    },
    {
      pillar: "Performance Efficiency",
      focus: "Edge Caching & Partitioned NoSQL",
      implementation:
        "CloudFront serves static PWA assets from edge locations while DynamoDB hash/range keys (userId + recipeId) provide fast per-user cookbook queries.",
    },
    {
      pillar: "Cost Optimization",
      focus: "Pay-Per-Request Scaling",
      implementation:
        "DynamoDB on-demand capacity, Lambda per-invocation billing, and static S3/CloudFront hosting keep idle infrastructure costs near zero.",
    },
  ] as WellArchitectedPillar[],
  terraformSnippet: `# main.tf — Least-Privilege Lambda & DynamoDB Table
resource "aws_dynamodb_table" "recipes" {
  name         = "recipe-keeper-vault"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "userId"
  range_key    = "recipeId"

  attribute {
    name = "userId"
    type = "S"
  }

  attribute {
    name = "recipeId"
    type = "S"
  }
}

resource "aws_iam_role_policy" "lambda_secrets" {
  name = "gemini-secret-access"
  role = aws_iam_role.lambda_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action   = ["secretsmanager:GetSecretValue"]
      Effect   = "Allow"
      Resource = aws_secretsmanager_secret.gemini.arn
    }]
  })
}`,
};

export const TOPOLOGY_NODES: TopologyNode[] = [
  {
    id: "client",
    label: "User",
    sublabel: "PWA Client",
    category: "client",
    x: 16,
    y: 48,
    width: 66,
    height: 46,
    inAwsRegion: false,
    role: "Offline-capable Progressive Web App served to browsers and mobile devices with Service Worker caching.",
    securityNote: "Holds only short-lived Cognito JWT tokens — no embedded API keys.",
  },
  {
    id: "route53",
    label: "Edge DNS",
    sublabel: "TLS 1.3",
    category: "edge",
    x: 102,
    y: 48,
    width: 66,
    height: 46,
    inAwsRegion: false,
    role: "Global anycast DNS resolving client requests to the nearest CloudFront Point of Presence over HTTPS.",
    securityNote: "HTTPS-only edge termination with modern TLS 1.3 ciphers.",
  },
  {
    id: "cloudfront",
    label: "CloudFront",
    sublabel: "Edge CDN",
    category: "edge",
    x: 186,
    y: 48,
    width: 72,
    height: 46,
    inAwsRegion: false,
    role: "Global edge CDN delivering static PWA assets with low latency and TLS termination.",
    securityNote: "Private S3 origin access shields the web bucket from direct public listing.",
  },
  {
    id: "s3-web",
    label: "Amazon S3",
    sublabel: "Web Bucket",
    category: "storage",
    x: 310,
    y: 48,
    width: 76,
    height: 46,
    inAwsRegion: true,
    role: "Static frontend origin storing compiled PWA HTML, JS, CSS, and manifest assets.",
    securityNote: "Served exclusively behind CloudFront origin controls.",
  },
  {
    id: "secrets",
    label: "Secrets Mgr",
    sublabel: "Gemini Key",
    category: "security",
    x: 344,
    y: 112,
    width: 82,
    height: 44,
    inAwsRegion: true,
    role: "Encrypted vault storing the Google Gemini API credential outside source control and client bundles.",
    securityNote: "Accessible only by Lambda's execution role via a single-ARN GetSecretValue IAM policy.",
  },
  {
    id: "apigw",
    label: "API Gateway",
    sublabel: "CORS Proxy",
    category: "edge",
    x: 228,
    y: 192,
    width: 78,
    height: 46,
    inAwsRegion: true,
    role: "Managed REST API entry point authorizing Cognito JWT requests and routing scraping/AI extraction calls.",
    securityNote: "Enforces JWT authentication and handles CORS server-side.",
  },
  {
    id: "lambda",
    label: "AWS Lambda",
    sublabel: "Node.js Compute",
    category: "compute",
    x: 344,
    y: 192,
    width: 82,
    height: 46,
    inAwsRegion: true,
    role: "Serverless Node.js compute scraping recipe URLs, calling Gemini OCR/extraction, and persisting structured JSON.",
    securityNote: "Executes under a least-privilege IAM role scoped strictly to Secrets Manager, DynamoDB, and S3.",
  },
  {
    id: "dynamodb",
    label: "DynamoDB",
    sublabel: "Recipe JSON",
    category: "storage",
    x: 464,
    y: 192,
    width: 78,
    height: 46,
    inAwsRegion: true,
    role: "PAY_PER_REQUEST NoSQL table partitioned by userId (hash) and recipeId (range) for multi-tenant isolation.",
    securityNote: "Guest recruiter sessions remain isolated from personal cookbooks via the userId partition key.",
  },
  {
    id: "s3-photos",
    label: "Amazon S3",
    sublabel: "Photo Storage",
    category: "storage",
    x: 464,
    y: 256,
    width: 78,
    height: 46,
    inAwsRegion: true,
    role: "Private object storage bucket holding uploaded recipe images and extracted media assets.",
    securityNote: "Private bucket access mediated through authenticated backend workflows.",
  },
  {
    id: "gemini",
    label: "Google Gemini API",
    sublabel: "External AI Service",
    category: "external",
    x: 326,
    y: 332,
    width: 118,
    height: 42,
    inAwsRegion: false,
    role: "External multimodal AI endpoint invoked server-side for recipe OCR and structured JSON extraction.",
    securityNote: "Never called directly from the browser; credentials remain strictly server-side.",
  },
];

export const CLOUD_LABS: CloudLab[] = [
  {
    id: "aws-examples",
    eyebrow: "AWS SAA Study Codebase",
    title: "AWS-Examples",
    description:
      "A structured collection of AWS CLI scripts, IAM and networking templates, and hands-on lab exercises built while studying for the AWS Solutions Architect Associate certification.",
    highlights: [
      "CLI automation scripts for repeatable lab provisioning",
      "IAM policy boundaries and VPC networking templates",
    ],
    tags: ["AWS CLI", "Shell / Bash", "IAM & Networking"],
    repoUrl: "https://github.com/maxgkdev/AWS-Examples",
  },
  {
    id: "dummy-backend-project",
    eyebrow: "Security Fundamentals",
    title: "DevSecOps Pipeline Sandbox",
    description:
      "A sandbox backend repository focused on DevSecOps fundamentals — exploring automated pipeline security checks, secret hygiene, and hardened service configuration.",
    highlights: [
      "Automated CI/CD security check workflows",
      "Secret hygiene and hardened backend configuration patterns",
    ],
    tags: ["DevSecOps", "CI/CD Security", "Service Hardening"],
    repoUrl: "https://github.com/maxgkdev/Dummy-Backend-Project",
  },
];

export const TRACE_SCENARIOS: TraceScenario[] = [
  {
    id: "extract",
    shortLabel: "AI Extract",
    title: "POST /extract-recipe · AI Flow",
    endpoint: "POST /v1/extract",
    outcomeLabel: "200 OK",
    outcomeTone: "ok",
    totalMs: 746,
    summary:
      "Cognito JWT verified at API Gateway, secret retrieved at runtime from Secrets Manager, structured JSON extracted via Gemini, and persisted per userId.",
    steps: [
      {
        id: "ext-1",
        from: "client",
        to: "apigw",
        edgeId: "edge-client-apigw",
        label: "JWT Verified",
        log: 'apigw.authorizer: cognito_jwt="valid" route="POST /v1/extract"',
        latencyMs: 14,
        status: "ok",
      },
      {
        id: "ext-2",
        from: "apigw",
        to: "lambda",
        edgeId: "edge-apigw-lambda",
        label: "Warm Lambda Invoke",
        log: 'lambda.invoke: runtime="nodejs20.x" cold_start=false',
        latencyMs: 38,
        status: "ok",
      },
      {
        id: "ext-3",
        from: "lambda",
        to: "secrets",
        edgeId: "edge-lambda-secrets",
        label: "IAM GetSecretValue",
        log: 'iam.check: action="secretsmanager:GetSecretValue" resource="gemini-arn" effect="ALLOW"',
        latencyMs: 11,
        status: "ok",
      },
      {
        id: "ext-4",
        from: "lambda",
        to: "gemini",
        edgeId: "edge-lambda-gemini",
        label: "Gemini OCR & JSON",
        log: 'gemini.extract: mode="multimodal-json" fields=8 status=200',
        latencyMs: 640,
        status: "ok",
      },
      {
        id: "ext-5",
        from: "lambda",
        to: "dynamodb",
        edgeId: "edge-lambda-dynamodb",
        label: "DynamoDB PutItem",
        log: 'dynamodb.put: table="recipe-keeper-vault" pk="userId" sk="recipeId"',
        latencyMs: 19,
        status: "ok",
      },
      {
        id: "ext-6",
        from: "lambda",
        to: "s3-photos",
        edgeId: "edge-lambda-s3-photos",
        label: "S3 Private PutObject",
        log: 's3.put: bucket="recipe-photos-private" acl="private" status=200',
        latencyMs: 24,
        status: "ok",
      },
    ],
  },
  {
    id: "static",
    shortLabel: "Edge PWA",
    title: "GET / · Edge PWA",
    endpoint: "GET /index.html",
    outcomeLabel: "200 OK (HIT)",
    outcomeTone: "hit",
    totalMs: 24,
    summary:
      "Global CloudFront edge caches compiled PWA assets and verifies origin access controls without exposing the private S3 web bucket.",
    steps: [
      {
        id: "st-1",
        from: "client",
        to: "route53",
        edgeId: "edge-client-route53",
        label: "DNS Resolve",
        log: 'dns.edge: host="d2tjksce0qbw7r.cloudfront.net" routing="anycast" pop="eu-south-2"',
        latencyMs: 8,
        status: "hit",
      },
      {
        id: "st-2",
        from: "route53",
        to: "cloudfront",
        edgeId: "edge-route53-cloudfront",
        label: "TLS + Edge Cache HIT",
        log: 'cloudfront.edge: tls="1.3" x_cache="Hit from cloudfront"',
        latencyMs: 16,
        status: "hit",
      },
      {
        id: "st-3",
        from: "cloudfront",
        to: "s3-web",
        edgeId: "edge-cloudfront-s3-web",
        label: "OAC Origin Verified",
        log: 's3.origin: origin_access_control="verified" origin_hit=0ms',
        latencyMs: 0,
        status: "hit",
      },
    ],
  },
  {
    id: "unauth",
    shortLabel: "Chaos: 401",
    title: "Chaos: Invalid JWT",
    endpoint: "POST /v1/extract",
    outcomeLabel: "401 BLOCKED",
    outcomeTone: "blocked",
    totalMs: 12,
    summary:
      "API Gateway's Cognito authorizer rejects missing or tampered tokens at ingress — Lambda, Secrets Manager, Gemini, and DynamoDB are never invoked.",
    steps: [
      {
        id: "un-1",
        from: "client",
        to: "apigw",
        edgeId: "edge-client-apigw",
        label: "401 Unauthorized",
        log: 'apigw.authorizer: jwt="INVALID" status=401 downstream_invocations=0',
        latencyMs: 12,
        status: "blocked",
      },
    ],
  },
  {
    id: "offline",
    shortLabel: "Offline SW",
    title: "Offline PWA Cache",
    endpoint: "GET /recipes/saved",
    outcomeLabel: "200 OK (SW)",
    outcomeTone: "hit",
    totalMs: 3,
    summary:
      "Service Worker intercepts read requests offline and serves previously synced recipes directly from browser storage with zero AWS round-trips.",
    steps: [
      {
        id: "off-1",
        from: "client",
        to: "client",
        edgeId: null,
        label: "Service Worker HIT",
        log: 'sw.fetch: network="offline" cache="recipe-pwa-v1" aws_calls=0',
        latencyMs: 3,
        status: "hit",
      },
    ],
  },
];

export const TERRAFORM_APPLY_STEPS: TerraformApplyStep[] = [
  {
    id: "tf-1",
    resource: "aws_s3_bucket.web",
    action: "Creating...",
    duration: "1.1s",
  },
  {
    id: "tf-2",
    resource: "aws_dynamodb_table.recipes",
    action: "Creating...",
    duration: "4.2s",
    highlightLines: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
  },
  {
    id: "tf-3",
    resource: "aws_secretsmanager_secret.gemini",
    action: "Creating...",
    duration: "0.8s",
  },
  {
    id: "tf-4",
    resource: "aws_iam_role_policy.lambda_secrets",
    action: "Creating...",
    duration: "0.6s",
    highlightLines: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
  },
  {
    id: "tf-5",
    resource: "aws_lambda_function.extractor",
    action: "Creating...",
    duration: "3.4s",
  },
  {
    id: "tf-6",
    resource: "aws_apigatewayv2_api.rest",
    action: "Creating...",
    duration: "1.3s",
  },
  {
    id: "tf-7",
    resource: "aws_cloudfront_distribution.pwa",
    action: "Creating...",
    duration: "6.8s",
  },
];

export const BACKGROUND_PROJECTS: BackgroundProject[] = [
  {
    id: "phaseblitz",
    eyebrow: "Indie Action Platformer · AWS Serverless",
    title: "PHASEBLITZ",
    subtitle: "3-Stage Cyber Action Platformer & Cloud Leaderboard",
    description:
      "A 3-stage cyberpunk action platformer built on my custom vanilla JavaScript HTML5_Engine. Combines Dash-Strike, Air Slam, and Wall-Jump physics with multi-phase boss fights, responsive mobile controls, and a live AWS Lambda + DynamoDB World Record ghost leaderboard.",
    highlights: [
      "3-stage campaign with multi-phase bosses, finite power-ups, and 60fps canvas VFX",
      "Live AWS API Gateway, Lambda & DynamoDB global leaderboard with WR ghost racing",
      "Responsive desktop, gamepad, and mobile touch controls — playable inline or on itch.io",
    ],
    tags: ["Vanilla JS", "HTML5_Engine", "AWS Lambda", "DynamoDB", "Terraform", "Canvas API"],
    ctaLabel: "Play in Browser",
    href: "./projects/phaseblitz/index.html",
    secondaryCtaLabel: "Play on itch.io",
    secondaryHref: "https://maxgk10.itch.io/phaseblitz",
    isInternalPlayable: true,
  },
  {
    id: "lumkee",
    eyebrow: "Collaborative Game Development",
    title: "Lumkee",
    subtitle: "Gameplay Systems & Player HUD",
    description:
      "A collaborative game development project where I engineered core gameplay mechanics—implementing interactive item systems, coin collection logic, and the custom player HUD.",
    highlights: [
      "Interactive item pickup and state transition mechanics",
      "Coin collection logic and scoring pipeline",
      "Custom player HUD synchronized to real-time game state",
    ],
    tags: ["Gameplay Systems", "UI / HUD Engineering", "State Logic"],
    ctaLabel: "View on Itch.io",
    href: "https://hasusstudio.itch.io/lumkee",
    isInternalPlayable: false,
  },
];

export const CAPABILITIES: DomainCapability[] = [
  {
    id: "compute-edge",
    index: "01",
    title: "Compute & Edge",
    tagline: "Low-latency serverless delivery",
    summary:
      "Event-driven Node.js workloads paired with global CDN caching, private object origins, and managed API routing keep latency low and idle spend near zero.",
    principle: "Origin Access Control keeps static origins completely private behind the edge.",
    accent: "sky",
    pills: [
      { name: "AWS Lambda", role: "Stateless event-driven compute & API handlers" },
      { name: "API Gateway", role: "Managed REST ingress & server-side CORS proxy" },
      { name: "CloudFront & Route 53", role: "Global HTTPS edge delivery & DNS routing" },
      { name: "Amazon S3", role: "Static asset hosting & private object storage" },
    ],
  },
  {
    id: "security-identity",
    index: "02",
    title: "Security & Identity",
    tagline: "Zero-trust boundaries by default",
    summary:
      "Workloads run under scoped IAM execution roles with token verification at ingress, encrypted runtime secret retrieval, and strict tenant data isolation.",
    principle: "Zero API keys shipped in browser bundles or committed to Git.",
    accent: "emerald",
    pills: [
      { name: "AWS Cognito JWT", role: "Edge token authorization & session isolation" },
      { name: "AWS IAM", role: "Least-privilege single-ARN execution policies" },
      { name: "Secrets Manager", role: "Encrypted runtime credential retrieval" },
      { name: "DynamoDB Isolation", role: "Partitioned multi-tenant key modeling" },
    ],
  },
  {
    id: "iac-delivery",
    index: "03",
    title: "Infrastructure as Code",
    tagline: "Repeatable declarative stacks",
    summary:
      "Tables, IAM policies, API routes, and edge distributions are authored declaratively in Terraform so environments rebuild cleanly without console drift.",
    principle: "Reviewable plans and deterministic provisioning across environments.",
    accent: "amber",
    pills: [
      { name: "Terraform HCL", role: "End-to-end declarative AWS provisioning" },
      { name: "State Management", role: "Consistent resource dependency tracking" },
      { name: "GitHub Actions", role: "Automated CI/CD build, lint & deploy pipelines" },
      { name: "Linux & Bash", role: "CLI automation, verification & lab scripting" },
    ],
  },
  {
    id: "systems-eng",
    index: "04",
    title: "Systems Engineering",
    tagline: "Systems & runtime rigor",
    summary:
      "Cloud architecture grounded in hands-on software engineering — TypeScript APIs, finite state machines, physics loops, and C#/C++ fundamentals.",
    principle: "Clear data flow and predictable state transitions at every layer.",
    accent: "orange",
    pills: [
      { name: "Node.js & TypeScript", role: "Serverless Node.js runtimes & TypeScript apps" },
      { name: "C# & C++", role: "Object-oriented & systems programming foundation" },
      { name: "State Machines", role: "Deterministic lifecycle & gameplay logic" },
      { name: "Async Pipelines", role: "JSON-driven asset, scraping & event flows" },
    ],
  },
];
