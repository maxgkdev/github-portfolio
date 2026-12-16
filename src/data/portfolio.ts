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

export interface CloudLab {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  tags: string[];
  repoUrl: string;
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

export interface SkillGroup {
  id: string;
  title: string;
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
  statusBadge: "AWS Solutions Architect Associate Candidate",
  headlineTop: "Architecting Cloud.",
  headlineBottom: "Engineering Systems.",
  subtitle:
    "Designing resilient, serverless AWS infrastructure provisioned with Terraform, backed by a systems foundation in backend and game engine engineering.",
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

export const FEATURED_PROJECT = {
  eyebrow: "Serverless PWA Migration · Supabase & Netlify to AWS",
  title: "Recipe Keeper & AI Extractor",
  summary:
    "Migrated an AI-powered Progressive Web App from Supabase and Netlify into a fully serverless AWS production stack. Provisioned end-to-end with Terraform for repeatable deployments.",
  liveDemoUrl: "https://d2tjksce0qbw7r.cloudfront.net/",
  sourceCodeUrl: "https://github.com/maxgkdev/recipe-keeper-aws-serverless",
  demoCredentials: "guest@recipekeeper.com / HireMe2026!",
  regionLabel: "AWS eu-south-2 (Spain)",
  highlights: [
    {
      service: "API Gateway & Lambda (Node.js)",
      detail:
        "Server-side scraping and AI extraction layer bypassing browser CORS restrictions.",
    },
    {
      service: "Secrets Manager & IAM",
      detail:
        "Google Gemini API credentials isolated behind least-privilege Lambda execution policies.",
    },
    {
      service: "AWS Cognito",
      detail:
        "JWT authentication separating guest recruiter sessions from synchronized personal cookbooks.",
    },
    {
      service: "DynamoDB & S3",
      detail:
        "NoSQL data partitioned by userId and recipeId alongside private S3 image buckets.",
    },
    {
      service: "CloudFront & Route 53",
      detail:
        "Global HTTPS edge delivery paired with offline-capable Service Worker caching.",
    },
  ],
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
    tags: ["AWS CLI", "Shell / Bash", "IAM & Networking"],
    repoUrl: "https://github.com/maxgkdev/AWS-Examples",
  },
  {
    id: "dummy-backend-project",
    eyebrow: "Security Fundamentals",
    title: "Dummy-Backend-Project",
    description:
      "A sandbox backend repository focused on DevSecOps fundamentals—exploring automated pipeline security checks, secret hygiene, and hardened service configuration.",
    tags: ["DevSecOps", "CI/CD Security", "Backend Patterns"],
    repoUrl: "https://github.com/maxgkdev/Dummy-Backend-Project",
  },
];

export const BACKGROUND_PROJECTS: BackgroundProject[] = [
  {
    id: "neon-escape",
    eyebrow: "University Project · 2D Physics",
    title: "Neon Escape",
    subtitle: "Custom JavaScript Engine Platformer",
    description:
      "A university 2D action-platformer built with vanilla JavaScript, CSS, and my custom HTML5_Engine framework. Implemented custom player physics and state-machine animations paired with an asynchronous JSON pipeline for level geometry, power-ups, and enemy behaviors.",
    highlights: [
      "Box2D rigid-body physics integrated with custom state-machine animations",
      "Asynchronous level.json parser spawning geometry, enemies, and power-ups",
      "Preserved as a playable static route in this repository",
    ],
    tags: ["Vanilla JS", "HTML5_Engine", "Box2D", "JSON Pipeline", "Canvas API"],
    ctaLabel: "Play in Browser",
    href: "./projects/neon-escapes/index.html",
    secondaryCtaLabel: "Engine Source",
    secondaryHref: "https://github.com/maxgkdev/HTML5_Engine",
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

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: "cloud-iac",
    title: "AWS & Infrastructure",
    summary: "Serverless architecture and reproducible provisioning.",
    items: [
      {
        name: "Compute & Edge",
        detail: "AWS Lambda, API Gateway, Amazon S3, CloudFront, Route 53",
      },
      {
        name: "Infrastructure as Code",
        detail: "Terraform HCL, modular provisioning, state management",
      },
      {
        name: "Delivery & Tooling",
        detail: "Git, GitHub Actions, Linux, Bash scripting",
      },
    ],
  },
  {
    id: "security-data",
    title: "Security & Data",
    summary: "Identity isolation, secret hygiene, and NoSQL modeling.",
    items: [
      {
        name: "Identity & Access",
        detail: "AWS IAM least-privilege policies, AWS Cognito JWT auth",
      },
      {
        name: "Secrets Management",
        detail: "AWS Secrets Manager runtime retrieval, zero client keys",
      },
      {
        name: "Storage & Databases",
        detail: "DynamoDB partition/sort key modeling, private S3 buckets",
      },
    ],
  },
  {
    id: "systems-eng",
    title: "Software Engineering",
    summary: "Backend development and low-level systems fundamentals.",
    items: [
      {
        name: "Backend & Web",
        detail: "Node.js, TypeScript, JavaScript (ES6+), React, REST APIs",
      },
      {
        name: "Systems Languages",
        detail: "C# and C++",
      },
      {
        name: "Core Patterns",
        detail: "Object-oriented design, finite state machines, async pipelines",
      },
    ],
  },
];
