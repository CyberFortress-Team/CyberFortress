/**
 * CyberFortress — Interactive Cyber Attack Detection, Simulation & Awareness Platform
 * Role: Member 1 (Frontend Developer & UI/UX Designer)
 * Core Vanilla JavaScript Engine & Shared Interactions
 */

document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  initSystemClock();
  initPasswordToggles();
  initScrollHighlighting();
});

/**
 * 1. Responsive Navbar & Mobile Drawer
 */
function initNavbar() {
  const toggleBtn = document.getElementById('navToggle');
  const navMenu = document.getElementById('navMenu');
  const navbar = document.querySelector('.navbar');

  if (toggleBtn && navMenu) {
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = navMenu.classList.toggle('open');
      if (window.innerWidth <= 768) {
        if (isOpen) {
          document.body.appendChild(navMenu);
          navMenu.style.cssText = 'position:fixed;top:86px;left:12px;right:12px;width:auto;max-width:none;display:flex;flex-direction:column;align-items:stretch;background:#020b18;border:1px solid rgba(103,232,249,.35);border-radius:16px;padding:14px;z-index:99999;list-style:none;margin:0;';
          navMenu.querySelectorAll('li,a').forEach(el => { el.style.cssText = 'width:100%;max-width:100%;display:block;'; });
          navMenu.querySelectorAll('a').forEach(el => { el.style.padding='12px 10px'; el.style.fontSize='15px'; el.style.whiteSpace='normal'; el.style.textAlign='left'; });
        } else {
          navMenu.style.cssText = '';
        }
      }
      toggleBtn.classList.toggle('open');
      toggleBtn.setAttribute('aria-expanded', isOpen);
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!navMenu.contains(e.target) && !toggleBtn.contains(e.target)) {
        navMenu.classList.remove('open');
        toggleBtn.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Close menu when pressing Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        navMenu.classList.remove('open');
        toggleBtn.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // Close menu on link click
    navMenu.querySelectorAll('.nav-link').forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        toggleBtn.classList.remove('open');
        toggleBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Scroll effect on Navbar
  if (navbar) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) {
        navbar.classList.add('scrolled');
      } else {
        navbar.classList.remove('scrolled');
      }
    });
  }
}

/**
 * 2. Active Link Highlighting
 */
function initScrollHighlighting() {
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.nav-link');

  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (href && currentPath.endsWith(href) && href !== '#' && href !== 'index.html') {
      link.classList.add('active');
    }
  });
}

/**
 * 3. Live Cyber Telemetry Clock in Footer
 */
function initSystemClock() {
  const clockElements = document.querySelectorAll('#systemClock, #footerClock');
  if (!clockElements.length) return;

  function updateClock() {
    const now = new Date();
    const utcHours = String(now.getUTCHours()).padStart(2, '0');
    const utcMinutes = String(now.getUTCMinutes()).padStart(2, '0');
    const utcSeconds = String(now.getUTCSeconds()).padStart(2, '0');
    const clockText = `UTC ${utcHours}:${utcMinutes}:${utcSeconds}`;
    
    clockElements.forEach(el => {
      el.textContent = clockText;
    });
  }

  updateClock();
  setInterval(updateClock, 1000);
}

/**
 * 4. Password Visibility Toggler Utility
 */
function initPasswordToggles() {
  const toggleButtons = document.querySelectorAll('[data-toggle-password]');
  toggleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;

      if (input.type === 'password') {
        input.type = 'text';
        btn.setAttribute('aria-label', 'Hide password');
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
      } else {
        input.type = 'password';
        btn.setAttribute('aria-label', 'Show password');
        btn.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
      }
    });
  });
}

/**
 * 5. Password Evaluation Engine (Member 1 Assigned Feature)
 * Real-time client-side analysis: length, character variety, common patterns,
 * Shannon entropy calculation (H = L * log2(R)), and GPU crack time estimation.
 * Note: Educational only; never stores or sends passwords to external servers.
 */
function evaluatePassword(password) {
  const result = {
    score: 0, // 0 to 5
    status: 'Too Weak',
    className: 'weak',
    length: password ? password.length : 0,
    hasLower: /[a-z]/.test(password || ''),
    hasUpper: /[A-Z]/.test(password || ''),
    hasNumber: /[0-9]/.test(password || ''),
    hasSpecial: /[^A-Za-z0-9]/.test(password || ''),
    isCommon: false,
    charPool: 0,
    entropy: 0,
    crackTime: 'Instant',
    feedback: []
  };

  if (!password) {
    result.status = 'Enter Password';
    result.className = '';
    return result;
  }

  // Character pool calculation
  let pool = 0;
  if (result.hasLower) pool += 26;
  if (result.hasUpper) pool += 26;
  if (result.hasNumber) pool += 10;
  if (result.hasSpecial) pool += 32;
  result.charPool = pool;

  // Shannon Entropy: H = L * log2(R)
  if (pool > 0 && result.length > 0) {
    result.entropy = Math.round(result.length * Math.log2(pool) * 10) / 10;
  }

  // Common predictable passwords check
  const commonPasswords = [
    'password', '123456', '12345678', 'qwerty', 'admin', 'welcome',
    'letmein', 'football', 'monkey', 'login', 'cyberfortress', 'password123',
    'admin123', 'shadow', 'dragon', 'master', 'trustno1', 'iloveyou'
  ];

  if (commonPasswords.includes(password.toLowerCase().trim())) {
    result.isCommon = true;
    result.score = 1;
    result.status = 'Vulnerable (Common)';
    result.className = 'weak';
    result.crackTime = 'Under 1 Millisecond (Precomputed Dictionary Hash)';
    result.feedback.push('Predictable or widely breached password.');
    return result;
  }

  // Points calculation
  let points = 0;
  if (result.length >= 8) points++;
  if (result.length >= 12) points++;
  if (result.hasLower && result.hasUpper) points++;
  if (result.hasNumber) points++;
  if (result.hasSpecial) points++;

  // Strength grading & Crack time based on points & Shannon entropy
  if (points <= 2 || result.entropy < 28) {
    result.score = 1;
    result.status = 'Weak';
    result.className = 'weak';
    result.crackTime = 'Instant to Few Seconds';
    result.feedback.push('Use at least 12 characters and combine uppercase, numbers, and symbols.');
  } else if (points === 3 || result.entropy < 45) {
    result.score = 2;
    result.status = 'Fair';
    result.className = 'fair';
    result.crackTime = 'Several Hours to Few Days';
    result.feedback.push('Good start. Add more special characters or length for maximum resistance.');
  } else if (points === 4 || result.entropy < 65) {
    result.score = 3;
    result.status = 'Good';
    result.className = 'good';
    result.crackTime = 'Months to Several Years';
    result.feedback.push('Solid password complexity. Resistant to simple dictionary attacks.');
  } else if (points === 5 && (result.length < 14 || result.entropy < 80)) {
    result.score = 4;
    result.status = 'Strong';
    result.className = 'strong';
    result.crackTime = 'Centuries (10,000+ Years)';
    result.feedback.push('Excellent entropy! Highly resistant to GPU brute-force attacks.');
  } else {
    result.score = 5;
    result.status = 'Cyber-Fortified';
    result.className = 'cyber-fortified';
    result.crackTime = 'Billions of Years (Quantum-Resistant Entropy)';
    result.feedback.push('Maximum security! Near-impossible to crack via brute force.');
  }

  return result;
}

// Export for usage across modules
window.CyberFortress = {
  evaluatePassword
};
