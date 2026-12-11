// 1. Reveal-Once Intersection Observer (Prevents tall mobile cards from vanishing on scroll)
const revealElements = document.querySelectorAll('.scroll-reveal');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          obs.unobserve(entry.target);
        }
      });
    },
    {
      root: null,
      rootMargin: '0px 0px -32px 0px',
      threshold: 0.05,
    }
  );

  revealElements.forEach((el) => observer.observe(el));
} else {
  revealElements.forEach((el) => el.classList.add('active'));
}

// 2. Interactive Architecture / Terraform IaC Tab Switcher
const tabButtons = document.querySelectorAll('.tab-btn');
const panels = {
  diagram: document.getElementById('panel-diagram'),
  iac: document.getElementById('panel-iac'),
};
const expandBtn = document.getElementById('expand-diagram-btn');
const copyHclBtn = document.getElementById('copy-hcl-btn');

tabButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetTab = btn.getAttribute('data-tab');

    tabButtons.forEach((b) => {
      const isTarget = b === btn;
      b.classList.toggle('active', isTarget);
      b.setAttribute('aria-selected', String(isTarget));
    });

    Object.entries(panels).forEach(([key, panel]) => {
      if (!panel) return;
      const isTarget = key === targetTab;
      panel.classList.toggle('active', isTarget);
      panel.hidden = !isTarget;
    });

    if (expandBtn && copyHclBtn) {
      expandBtn.classList.toggle('is-hidden', targetTab !== 'diagram');
      copyHclBtn.classList.toggle('is-hidden', targetTab !== 'iac');
    }
  });
});

// 3. Interactive SVG Topology Node Inspector
const NODE_DETAILS = {
  user: {
    badge: 'User · PWA Client',
    text: 'Installable Progressive Web App with offline Service Worker caching and JWT-authenticated session state.',
  },
  route53: {
    badge: 'Amazon Route 53',
    text: 'DNS routing directing client requests cleanly to the CloudFront global edge distribution.',
  },
  cloudfront: {
    badge: 'Amazon CloudFront',
    text: 'Global HTTPS edge CDN serving static PWA assets from S3 with low latency and origin access isolation.',
  },
  s3web: {
    badge: 'Amazon S3 · Web Bucket',
    text: 'Private static hosting bucket for compiled PWA assets, served exclusively through CloudFront.',
  },
  secrets: {
    badge: 'AWS Secrets Manager',
    text: 'Stores the Google Gemini API key server-side; zero credentials are ever bundled into client code.',
  },
  apigw: {
    badge: 'API Gateway + Cognito',
    text: 'Validates AWS Cognito JWT tokens to isolate guest recruiter sessions and proxies CORS-safe requests to Lambda.',
  },
  lambda: {
    badge: 'AWS Lambda',
    text: 'Node.js compute layer bypassing browser CORS limits for recipe scraping and calling Gemini OCR under a strictly scoped IAM role.',
  },
  dynamodb: {
    badge: 'Amazon DynamoDB',
    text: 'On-demand (PAY_PER_REQUEST) NoSQL table partitioned by userId and sorted by recipeId for multi-tenant isolation.',
  },
  s3photos: {
    badge: 'Amazon S3 · Photo Storage',
    text: 'Private object storage bucket holding user-uploaded recipe photos decoupled from NoSQL metadata.',
  },
  gemini: {
    badge: 'Google Gemini API',
    text: 'External AI service invoked exclusively from Lambda for OCR and structured recipe ingredient extraction.',
  },
};

const inspectorBadge = document.getElementById('inspector-badge');
const inspectorText = document.getElementById('inspector-text');
const svgNodes = document.querySelectorAll('#arch-svg .node-box');

function selectNode(nodeEl) {
  const key = nodeEl.getAttribute('data-node');
  const detail = NODE_DETAILS[key];
  if (!detail || !inspectorBadge || !inspectorText) return;

  svgNodes.forEach((n) => n.classList.remove('is-selected'));
  nodeEl.classList.add('is-selected');
  inspectorBadge.textContent = detail.badge;
  inspectorText.textContent = detail.text;
}

svgNodes.forEach((nodeEl) => {
  nodeEl.addEventListener('click', () => selectNode(nodeEl));
  nodeEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectNode(nodeEl);
    }
  });
});

// 4. Fullscreen Diagram Modal
const diagramModal = document.getElementById('diagram-modal');
const modalSvgSlot = document.getElementById('modal-svg-slot');
const closeModalBtn = document.getElementById('close-modal-btn');
const sourceSvg = document.getElementById('arch-svg');

if (expandBtn && diagramModal && modalSvgSlot && sourceSvg) {
  expandBtn.addEventListener('click', () => {
    modalSvgSlot.innerHTML = '';
    const clone = sourceSvg.cloneNode(true);
    clone.removeAttribute('id');
    modalSvgSlot.appendChild(clone);
    diagramModal.showModal();
  });

  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => diagramModal.close());
  }

  diagramModal.addEventListener('click', (e) => {
    if (e.target === diagramModal) {
      diagramModal.close();
    }
  });
}

// 5. Clipboard Helpers (Demo Credentials, Terraform HCL, Contact Email)
function attachCopyFeedback(button, getValue, copiedText) {
  if (!button) return;
  const label = button.querySelector('.btn-label') || button;
  const originalText = label.textContent;
  let resetTimer = null;

  button.addEventListener('click', async () => {
    const value = getValue();
    try {
      await navigator.clipboard.writeText(value);
      label.classList.add('transitioning');
      setTimeout(() => {
        label.textContent = copiedText;
        label.classList.remove('transitioning');
      }, 90);

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        label.classList.add('transitioning');
        setTimeout(() => {
          label.textContent = originalText;
          label.classList.remove('transitioning');
        }, 90);
      }, 2200);
    } catch {
      label.textContent = value;
    }
  });
}

const copyCredsBtn = document.querySelector('.copy-creds-btn');
attachCopyFeedback(
  copyCredsBtn,
  () => copyCredsBtn.getAttribute('data-creds') || '',
  'Copied Guest Login!'
);

const copyEmailBtn = document.querySelector('.copy-email-btn');
attachCopyFeedback(
  copyEmailBtn,
  () => copyEmailBtn.getAttribute('data-email') || '',
  'Email Copied!'
);

const hclCodeEl = document.getElementById('hcl-code');
attachCopyFeedback(
  copyHclBtn,
  () => (hclCodeEl ? hclCodeEl.textContent.trim() : ''),
  'Copied HCL!'
);

// 6. Active Navigation ScrollSpy
const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
const trackedSections = Array.from(navLinks)
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

if ('IntersectionObserver' in window && trackedSections.length > 0) {
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = `#${entry.target.id}`;
        navLinks.forEach((link) => {
          link.classList.toggle('active-link', link.getAttribute('href') === id);
        });
      });
    },
    {
      rootMargin: '-35% 0px -55% 0px',
      threshold: 0,
    }
  );
  trackedSections.forEach((sec) => spy.observe(sec));
}