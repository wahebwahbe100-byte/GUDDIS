/* GUDDIS — progressive, staged scroll motion derived from BABIN BAU's supplied
   assets/motion.js. Content stays in normal document flow, no whole-section fade,
   and every reveal happens only once. Never affects the existing hero sliders. */
(() => {
  'use strict';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) return;

  const seen = new Set();
  const targets = [];
  function add(selector, { direction, step = 0, columns = 0 } = {}) {
    // Delay within a row, not across the entire page or long grid.
    [...document.querySelectorAll(selector)].forEach((node, index) => {
      if (seen.has(node) || node.closest('[hidden], dialog, .hero-slider, .hero-carousel, .mobile-nav, .guddis-nav-mobile, .gd-hero, .aliev-text-hero')) return;
      if (node.getClientRects().length === 0) return;
      seen.add(node);
      node.classList.add('guddis-reveal');
      if (direction === 'left' || direction === 'right') node.classList.add('guddis-reveal-' + direction);
      if (step) node.style.setProperty('--guddis-reveal-delay', `${Math.min((columns ? index % columns : index) * step, 330)}ms`);
      targets.push(node);
    });
  }

  // Homepage: paired columns, calm card cadence, and the process steps.
  add('.page-home .section-kicker');
  add('.guddis-icon-intro');
  add('.guddis-icon-grid > .guddis-icon-card', { step: 95, columns: 3 });
  add('.guddis-reviews-heading-copy', { direction: 'left' });
  add('.guddis-reviews-heading-side', { direction: 'right' });
  add('.guddis-reviews-viewport');
  add('.guddis-reviews-controls');
  add('.page-home .section-intro');
  add('.page-home .service-category .category-top');
  add('.page-home .service-category .service-grid > .service-card', { step: 95, columns: 3 });
  add('.about-section .about-copy', { direction: 'left' });
  add('.about-section .about-values > li', { direction: 'right', step: 125 });
  add('.page-home .process-heading', { direction: 'left' });
  add('.page-home .process-steps > li', { direction: 'right', step: 125 });
  add('.page-home .faq-layout > :first-child', { direction: 'left' });
  add('.page-home .faq-list > details', { direction: 'right', step: 80 });
  add('.page-home .project-cta-copy', { direction: 'left' });
  add('.page-home .project-cta-button', { direction: 'right' });

  // Transport and Reinigung overview pages. The old full-section reveal was
  // deliberately removed because it hid content and nested other animations.
  add('.object-showcase .showcase-heading, .object-showcase .section-heading');
  add('.object-showcase .object-card', { step: 85, columns: 4 });
  add('.mn-reference-services .mn-services-top, .mn-reference-services .mn-services-head');
  add('.problem-situation-grid > .problem-cards', { direction: 'left' });
  add('.problem-situation-grid > .problem-copy', { direction: 'right' });
  add('.service-comparison .comparison-heading, .service-comparison .comparison-table-wrap');
  add('.mn-solution-heading');
  add('.mn-solution-grid > *', { step: 110, columns: 3 });
  add('.next-steps-reference h2');
  add('.next-steps-reference-grid > *', { step: 120, columns: 4 });
  add('.longform-features .longform-head > *', { step: 75 });
  add('.longform-features .longform-card', { step: 90, columns: 3 });
  add('.longform-faq .faq-heading, .longform-faq .longform-head');
  add('.longform-faq details', { step: 85, columns: 4 });
  add('.other-services .section-head');
  add('.other-services .other-service-card', { step: 90, columns: 3 });
  add('.cta .cta-panel');

  // Individual Transport and Reinigung detail pages share one component system.
  add('main > .gd-intro .gd-intro-grid > :first-child', { direction: 'left' });
  add('main > .gd-intro .gd-intro-grid > :last-child', { direction: 'right' });
  add('main > .gd-special .gd-section-head');
  add('main > .gd-problem .gd-problem-shell');
  add('main > .gd-solution .gd-solution-title');
  add('main > .gd-solution .gd-solution-list > *', { step: 105, columns: 3 });
  add('main > .gd-time-section .gd-time-grid > :first-child', { direction: 'left' });
  add('main > .gd-time-section .gd-time-grid > :last-child', { direction: 'right' });
  add('main > .gd-promise .gd-section-head');
  add('main > .gd-promise .gd-promise-grid > *', { step: 100, columns: 3 });
  add('main > .gd-areas .gd-section-head');
  add('main > .gd-areas .gd-area-grid > *', { step: 90, columns: 3 });
  add('main > .gd-services .gd-section-head');
  add('main > .gd-services .gd-service-grid > *', { step: 95, columns: 3 });
  add('main > .gd-next h2');
  add('main > .gd-next .gd-next-grid > *', { step: 110, columns: 3 });
  add('main > .gd-cta .gd-cta-box');

  // Contact page and shared footer. Skip form controls; do not animate inputs.
  add('.gd-special .gd-chips');
  add('.contact-page-intro .section-shell');
  add('.contact-section .contact-layout > .contact-copy', { direction: 'left' });
  add('.contact-section .contact-layout > .inquiry-form', { direction: 'right' });
  add('.guddis-footer-shell > .guddis-footer-layout');

  // Legal pages still receive smooth anchor scrolling and header shadow.
  const root = document.documentElement;
  // Prepare hidden states without transitioning from opacity 1 to 0.
  root.classList.add('guddis-motion-prep');

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.015, rootMargin: '0px 0px 5% 0px' });

  // Restore saved-scroll pages / hash links immediately; do not hide anything
  // above the viewport or under a current hash target.
  window.requestAnimationFrame(() => {
    root.classList.add('guddis-motion-ready');
    root.classList.remove('guddis-motion-prep');
    window.requestAnimationFrame(() => {
      for (const node of targets) {
        const rect = node.getBoundingClientRect();
        if (rect.bottom <= 0 || rect.top < window.innerHeight * 0.9) node.classList.add('is-revealed');
        else observer.observe(node);
      }
    });
  });

  // Keyboard focus must never land in an invisible reveal.
  document.addEventListener('focusin', (event) => {
    let node = event.target.closest?.('.guddis-reveal');
    while (node) {
      node.classList.add('is-revealed');
      observer.unobserve(node);
      node = node.parentElement?.closest('.guddis-reveal');
    }
  });

  // Remove staggering after the entrance so hover transitions never feel delayed.
  document.addEventListener('transitionend', (event) => {
    const node = event.target;
    if (event.propertyName !== 'opacity' || !(node instanceof Element) || !node.classList.contains('guddis-reveal')) return;
    node.style.removeProperty('--guddis-reveal-delay');
  }, {passive:true});

  function restoreContent() {
    root.classList.remove('guddis-motion-ready', 'guddis-motion-prep');
    observer.disconnect();
    targets.forEach(node => node.classList.add('is-revealed'));
  }
  reducedMotion.addEventListener?.('change', (event) => {
    if (event.matches) restoreContent();
  });

  // Shadow only: keep the existing header geometry and slider behavior intact.
  const header = document.querySelector('.site-header, .guddis-index-sticky-header');
  if (header) {
    let pending = false;
    const update = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        header.classList.toggle('guddis-has-scrolled', window.scrollY > 24);
        pending = false;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
  }
})();
