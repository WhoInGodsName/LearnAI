(() => {
  let backToTop = document.querySelector('.back-to-top');
  const header = document.querySelector('.site-header');

  if (!backToTop) {
    backToTop = document.createElement('a');
    backToTop.className = 'back-to-top';
    backToTop.href = '#top';
    backToTop.setAttribute('aria-label', 'Back to top');
    backToTop.textContent = '↑';
    document.body.append(backToTop);
  }

  if (header && !header.id) header.id = 'top';

  const updateBackToTop = () => {
    backToTop.classList.toggle('is-visible', window.scrollY > 360);
  };

  updateBackToTop();
  window.addEventListener('scroll', updateBackToTop, { passive: true });
  backToTop.addEventListener('click', (event) => {
    event.preventDefault();
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    window.scrollTo({ top: 0, behavior });
  });

  const toggle = header?.querySelector('.nav-toggle');
  const nav = header?.querySelector('#site-nav');
  if (!header || !toggle || !nav) return;
  if (header.dataset.navInitialized === 'true') return;
  header.dataset.navInitialized = 'true';

  const mobileLayout = window.matchMedia('(max-width: 700px)');
  const closeMenu = () => {
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open navigation menu');
    nav.hidden = true;
  };

  const syncLayout = () => {
    if (mobileLayout.matches) {
      if (toggle.getAttribute('aria-expanded') !== 'true') nav.hidden = true;
    } else {
      nav.hidden = false;
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open navigation menu');
    }
  };

  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!isOpen));
    toggle.setAttribute('aria-label', isOpen ? 'Open navigation menu' : 'Close navigation menu');
    nav.hidden = isOpen;
  });

  nav.addEventListener('click', (event) => {
    if (event.target.closest('a') && mobileLayout.matches) closeMenu();
  });

  document.addEventListener('click', (event) => {
    if (mobileLayout.matches && !header.contains(event.target)) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileLayout.matches) {
      closeMenu();
      toggle.focus();
    }
  });

  mobileLayout.addEventListener('change', syncLayout);
  syncLayout();
})();
