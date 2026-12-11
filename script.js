// 1. Bidirectional Intersection Observer (Re-triggers animation on re-scroll)
const observerOptions = {
  root: null,
  rootMargin: '0px',
  threshold: 0.12
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('active');
    } else {
      entry.target.classList.remove('active');
    }
  });
}, observerOptions);

document.querySelectorAll('.scroll-reveal').forEach(element => {
  observer.observe(element);
});

// 2. Interactive Architecture / Terraform IaC Tab Switcher
const tabButtons = document.querySelectorAll('.tab-btn');
const panels = {
  diagram: document.getElementById('panel-diagram'),
  iac: document.getElementById('panel-iac')
};

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetTab = btn.getAttribute('data-tab');

    tabButtons.forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-selected', 'true');

    Object.keys(panels).forEach(key => {
      if (key === targetTab) {
        panels[key].classList.add('active');
      } else {
        panels[key].classList.remove('active');
      }
    });
  });
});

// 3. One-Click Recruiter Credential Copy with Blur Mask Transition
const copyBtn = document.querySelector('.copy-creds-btn');
if (copyBtn) {
  const label = copyBtn.querySelector('.btn-label');
  const originalText = label.textContent;

  copyBtn.addEventListener('click', async () => {
    const creds = copyBtn.getAttribute('data-creds');
    try {
      await navigator.clipboard.writeText(creds);
      
      label.classList.add('transitioning');
      setTimeout(() => {
        label.textContent = 'Copied Guest Login!';
        label.classList.remove('transitioning');
      }, 90);

      setTimeout(() => {
        label.classList.add('transitioning');
        setTimeout(() => {
          label.textContent = originalText;
          label.classList.remove('transitioning');
        }, 90);
      }, 2200);
    } catch (err) {
      label.textContent = creds;
    }
  });
}

// 4. Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    e.preventDefault();
    const targetId = this.getAttribute('href');
    if (targetId === '#') return;
    
    const targetElement = document.querySelector(targetId);
    if (targetElement) {
      const nav = document.querySelector('nav');
      const headerOffset = nav ? nav.offsetHeight + 12 : 60;
      const elementPosition = targetElement.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.scrollY - headerOffset;
  
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  });
});