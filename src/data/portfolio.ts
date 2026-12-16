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

export interface WellArchitectedPillar {
  pillar: string;
  focus: string;
  implementation: string;
}

export interface PillarCard {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  metric: string;
  metricLabel: string;
  icon: "layers" | "shield" | "cpu";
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
  runtimeMeta: string;
}

export interface CloudLab {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  tags: string[];
  repoUrl: string;
}

export interface SkillGroup {
  id: string;
  title: string;
  eyebrow: string;
  summary: string;
  items: {
    name: string;
    detail: string;
  }[];
}

export const PROFILE = {
  name: "Max González Koop",
  monogram: "MGK",
  role: "Cloud Solutions Architect",
  statusBadge: "AWS Solutions Architect Associate (SAA) Candidate",
  headlineTop: "Architecting Cloud.",
  headlineBottom: "Engineering Systems.",
  subtitle:
    "I design resilient, serverless backend infrastructure on AWS provisioned through Terraform, backed by a strong foundation in low-level game engine programming and deterministic state management.",
  email: "maxgonzalezkoop@gmail.com",
  githubUrl: "https://github.com/maxgkdev",
  linkedinUrl: "https://linkedin.com/in/max-gonzalez-koop-64b515263/",
  region: "eu-south-2",
  year: 2026,
} as const;

export const NAV_ITEMS: NavItem[] = [
  { label: "Architecture", href: "#featured" },
  { label: "Labs", href: "#labs" },
  { label: "Background", href: "#history" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

export const HERO_SPECS = [
  { label: "Primary Cloud", value: "AWS (eu-south-2)" },
  { label: "Provisioning", value: "Terraform (IaC)" },
  { label: "Architecture", value: "Serverless & Event-Driven" },
  { label: "Core Foundation", value: "Node.js, C#, C++, State Machines" },
] as const;

export const ARCHITECTURAL_PILLARS: PillarCard[] = [
  {
    id: "iac",
    eyebrow: "01 / Reproducibility",
    title: "Terraform-First Infrastructure",
    description:
      "Every AWS resource — from DynamoDB partition keys to CloudFront distributions and IAM execution policies — is declared in version-controlled HCL for repeatable, terminal-driven deployments.",
    metric: "100%",
    metricLabel: "Declarative IaC",
    icon: "layers",
  },
  {
    id: "security",
    eyebrow: "02 / Zero-Trust Boundaries",
    title: "Least-Privilege Security by Design",
    description:
      "Client bundles never hold secrets. External AI keys are isolated in AWS Secrets Manager behind tightly scoped Lambda IAM roles, paired with Cognito JWT session isolation.",
    metric: "0",
    metricLabel: "Exposed Client Keys",
    icon: "shield",
  },
  {
    id: "systems",
    eyebrow: "03 / Systems Foundation",
    title: "Deterministic State & Low-Level Rigor",
    description:
      "Years of engineering custom 2D physics loops, state machines, and asynchronous asset pipelines translate directly into disciplined, predictable cloud backends.",
    metric: "60fps",
    metricLabel: "Systems Precision",
    icon: "cpu",
  },
];

export const FEATURED_PROJECT = {
  eyebrow: "Serverless PWA Migration · Supabase/Netlify → AWS",
  title: "Recipe Keeper & AI Extractor",
  summary:
    "Migrated an AI-powered Progressive Web App from Supabase and Netlify into a fully serverless AWS production environment. Provisioned entirely via Terraform (IaC) with automated CI/CD for reproducible deployments.",
  liveDemoUrl: "https://d2tjksce0qbw7r.cloudfront.net/",
  sourceCodeUrl: "https://github.com/maxgkdev/recipe-keeper-aws-serverless",
  demoCredentials: "guest@recipekeeper.com / HireMe2026!",
  demoEmail: "guest@recipekeeper.com",
  demoPassword: "HireMe2026!",
  regionLabel: "AWS Region: eu-south-2 (Spain)",
  highlights: [
    {
      service: "API Gateway & Lambda (Node.js)",
      detail: "Bypassed browser CORS blocks for reliable server-side web scraping and AI orchestration.",
    },
    {
      service: "Secrets Manager & IAM",
      detail: "Locked Google Gemini AI keys behind strictly scoped least-privilege execution roles.",
    },
    {
      service: "AWS Cognito",
      detail: "Issued JWT tokens to isolate guest recruiter sessions from synchronized personal cookbooks.",
    },
    {
      service: "DynamoDB & S3",
      detail: "Partitioned NoSQL recipe records by userId alongside private S3 photo storage buckets.",
    },
    {
      service: "CloudFront CDN & Route 53",
      detail: "Global edge delivery paired with offline-capable Service Worker PWA caching.",
    },
  ],
  tags: [
    "AWS Serverless",
    "Terraform (IaC)",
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
        "Zero secrets in the browser. Cognito JWTs authenticate API Gateway requests while Lambda fetches the Gemini API key at runtime via a single-ARN Secrets Manager policy.",
    },
    {
      pillar: "Reliability",
      focus: "Managed Serverless Resilience",
      implementation:
        "Stateless Node.js Lambda compute paired with AWS-managed DynamoDB and S3 removes single-server failure domains and supports offline PWA reads via Service Worker caching.",
    },
    {
      pillar: "Performance Efficiency",
      focus: "Global Edge + Partitioned NoSQL",
      implementation:
        "CloudFront caches static PWA assets at the edge while DynamoDB hash/range keys (userId + recipeId) deliver single-digit millisecond cookbook lookups.",
    },
    {
      pillar: "Cost Optimization",
      focus: "Scale-to-Zero Billing",
      implementation:
        "DynamoDB PAY_PER_REQUEST, on-demand Lambda invocations, and static S3/CloudFront hosting eliminate idle compute spend while remaining instantly ready for traffic bursts.",
    },
  ] as WellArchitectedPillar[],
  terraformSnippet: `# main.tf - Least-Privilege Lambda & DynamoDB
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
    securityNote: "Holds only short-lived Cognito JWT tokens — zero embedded API keys.",
  },
  {
    id: "route53",
    label: "Route 53",
    sublabel: "DNS",
    category: "edge",
    x: 102,
    y: 48,
    width: 66,
    height: 46,
    inAwsRegion: false,
    role: "Authoritative DNS routing client traffic to the nearest CloudFront edge distribution.",
    securityNote: "Edge entry layer with HTTPS-only resolution.",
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
    securityNote: "Private S3 origin access keeps the web bucket shielded from direct public listing.",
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
    role: "Durable static frontend origin storing compiled PWA HTML, JS, CSS, and manifest assets.",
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
    role: "Encrypted secret vault storing the Google Gemini API credential outside source control and client bundles.",
    securityNote: "Accessible only by Lambda's execution role via single-ARN GetSecretValue IAM policy.",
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
    securityNote: "Enforces JWT authentication and cleanly bypasses browser CORS limits server-side.",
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
    role: "Serverless Node.js orchestration runtime scraping recipe URLs, calling Gemini OCR/extraction, and persisting structured JSON.",
    securityNote: "Runs under a least-privilege IAM role scoped strictly to Secrets Manager, DynamoDB, and S3.",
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
    role: "PAY_PER_REQUEST NoSQL table partitioned by userId (hash) and recipeId (range) for fast multi-tenant isolation.",
    securityNote: "Recruiter guest sessions stay isolated from personal cookbooks via userId partition key.",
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
    role: "External multimodal AI endpoint invoked exclusively server-side for recipe OCR and structured JSON extraction.",
    securityNote: "Never contacted directly from the browser; credentials remain strictly server-side.",
  },
];

export const CLOUD_LABS: CloudLab[] = [
  {
    id: "aws-examples",
    eyebrow: "AWS SAA Study Codebase",
    title: "AWS-Examples",
    description:
      "A structured collection of AWS CLI scripts, IAM/networking templates, and hands-on lab exercises built while studying for the AWS Solutions Architect Associate certification.",
    tags: ["AWS CLI", "Shell / Bash", "IAM & Networking"],
    repoUrl: "https://github.com/maxgkdev/AWS-Examples",
  },
  {
    id: "dummy-backend-project",
    eyebrow: "Security Fundamentals",
    title: "Dummy-Backend-Project",
    description:
      "A sandbox backend repository built to practice DevSecOps fundamentals—exploring automated pipeline security checks, secret hygiene, and hardened service configuration.",
    tags: ["DevSecOps", "CI/CD Security", "Backend Patterns"],
    repoUrl: "https://github.com/maxgkdev/Dummy-Backend-Project",
  },
];

export const BACKGROUND_PROJECTS: BackgroundProject[] = [
  {
    id: "neon-escape",
    eyebrow: "2D Systems & Physics",
    title: "Neon Escape",
    subtitle: "Custom Engine Platformer — Playable Static Route",
    description:
      "A 2D action-platformer developed using vanilla JavaScript, CSS, and a custom engine framework (HTML5_Engine). Engineered custom player physics and state machine animations, pairing them with an asynchronous JSON pipeline to dynamically parse and instantiate level geometry, power-up entities, and enemy behaviors.",
    highlights: [
      "Box2D rigid-body physics integrated with custom state-machine animations",
      "Asynchronous level.json parser spawning geometry, enemies, and power-ups",
      "Self-contained static runtime preserved directly inside this portfolio",
    ],
    tags: ["Vanilla JS", "HTML5_Engine", "Box2D", "JSON Pipeline", "Canvas API"],
    ctaLabel: "Play in Browser",
    href: "./projects/neon-escapes/index.html",
    secondaryCtaLabel: "Engine Source",
    secondaryHref: "https://github.com/maxgkdev/HTML5_Engine",
    isInternalPlayable: true,
    runtimeMeta: "800×600 Canvas · Box2D · Live Static Build",
  },
  {
    id: "lumkee",
    eyebrow: "Collaborative Game Dev",
    title: "Lumkee",
    subtitle: "Core Gameplay Systems & Player HUD",
    description:
      "A collaborative game development project where I was responsible for engineering core gameplay mechanics. I implemented the interactive item systems, coin collection logic, and the custom player HUD.",
    highlights: [
      "Interactive item pickup and state transition mechanics",
      "Deterministic coin collection logic and scoring pipeline",
      "Custom responsive player HUD synced to real-time gameplay state",
    ],
    tags: ["Gameplay Systems", "UI / HUD Engineering", "State Logic", "Team Delivery"],
    ctaLabel: "View on Itch.io",
    href: "https://hasusstudio.itch.io/lumkee",
    isInternalPlayable: false,
    runtimeMeta: "Published Build · Itch.io Release",
  },
];

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: "cloud-iac",
    eyebrow: "01 / Cloud & IaC",
    title: "AWS Infrastructure & Delivery",
    summary: "Designing scalable, reproducible serverless architectures.",
    items: [
      {
        name: "AWS Compute & Edge",
        detail: "Lambda, API Gateway, S3, CloudFront, Route 53",
      },
      {
        name: "Infrastructure as Code",
        detail: "Terraform HCL modules, state management, reproducible deploys",
      },
      {
        name: "CI/CD & Automation",
        detail: "Git, GitHub Actions, Linux / Bash terminal workflows",
      },
    ],
  },
  {
    id: "security-data",
    eyebrow: "02 / Security & Data",
    title: "Identity, Secrets & NoSQL",
    summary: "Hardening cloud boundaries with least-privilege controls.",
    items: [
      {
        name: "Identity & Access",
        detail: "AWS IAM scoped execution policies, AWS Cognito JWT isolation",
      },
      {
        name: "Secrets Management",
        detail: "AWS Secrets Manager runtime key retrieval, zero client exposure",
      },
      {
        name: "NoSQL & Object Storage",
        detail: "DynamoDB partition/sort key modeling, private S3 buckets",
      },
    ],
  },
  {
    id: "systems-eng",
    eyebrow: "03 / Engineering Core",
    title: "Systems & Application Code",
    summary: "Low-level discipline applied to modern web & backend stacks.",
    items: [
      {
        name: "Backend & Web",
        detail: "Node.js, TypeScript, JavaScript (ES6+), React, REST APIs",
      },
      {
        name: "Systems Languages",
        detail: "C# & C++ performance-minded engineering",
      },
      {
        name: "Architecture Patterns",
        detail: "Object-Oriented Programming, finite state machines, async pipelines",
      },
    ],
  },
];
