// Interactive Solution Explorer & Subtle Project Card 3D Hover Tilt (Single-Canvas Compliant)
// No secondary canvas or rAF loop — relies strictly on lightweight CSS/DOM updates.

const solutions = {
  ai: { code: 'AI', title: 'AI appointment receptionist', copy: 'Explore how an automated assistant can guide customer enquiries towards a booking.', href: '#receptionist-console', label: 'Try the demo ↗', shape: 'nexus' },
  software: { code: 'SAAS', title: 'Custom SaaS and enterprise platforms', copy: 'Build a tailored digital product, CMS or business workflow around your requirements.', href: '/services', label: 'Explore services ↗', shape: 'cube' },
  data: { code: 'BI', title: 'Business intelligence dashboards', copy: 'Turn structured information into useful dashboards, reporting and decision support.', href: '/portfolio', label: 'View portfolio ↗', shape: 'bars' },
  video: { code: 'MEDIA', title: 'Creative media and storytelling', copy: 'Explore video editing, post-production and content support for your brand.', href: '/portfolio#media-work', label: 'View media work ↗', shape: 'orbit' }
};

const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

export function initSpatialExperience(main) {
  if (!main) return () => {};
  const cleanup = [];
  const listen = (el, event, fn, opts) => {
    if (!el) return;
    el.addEventListener(event, fn, opts);
    cleanup.push(() => el.removeEventListener(event, fn, opts));
  };

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const paused = () => reduced.matches || document.body.classList.contains('modern-motion-off');

  let active = null;
  let pointerFrame = 0;
  let pending = null;

  const resetTilt = () => {
    if (active) {
      active.style.transform = '';
      active = null;
    }
    pending = null;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
  };

  const cardSelector = '.home-featured-card, .project-card, .media-project-card';
  listen(main, 'pointermove', (e) => {
    if (!fine.matches || paused() || e.pointerType === 'touch') {
      resetTilt();
      return;
    }
    const card = e.target instanceof Element ? e.target.closest(cardSelector) : null;
    if (card !== active) {
      resetTilt();
      active = card;
    }
    if (!card) return;
    pending = [e.clientX, e.clientY];
    if (pointerFrame) return;

    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!active || !pending || paused()) return;
      const r = active.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const rx = clamp((0.5 - (pending[1] - r.top) / r.height) * 6, -3, 3);
      const ry = clamp(((pending[0] - r.left) / r.width - 0.5) * 6, -3, 3);
      active.style.transform = `perspective(1000px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
    });
  }, { passive: true });

  listen(main, 'pointerleave', resetTilt, { passive: true });
  listen(main, 'focusin', resetTilt, { passive: true });
  listen(fine, 'change', resetTilt);

  const explorer = main.querySelector('#solutions');
  let activeSolutions = solutions;
  if (explorer?.dataset?.pathwaysJson) {
    try {
      const parsed = JSON.parse(explorer.dataset.pathwaysJson);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) {
        activeSolutions = parsed;
      }
    } catch {}
  }

  const stage = main.querySelector('[data-goal-scene]');
  const buttons = [...main.querySelectorAll('[data-goal]')];
  if (stage && buttons.length) {
    const select = (key) => {
      const solution = activeSolutions[key];
      if (!solution) return;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.goal === key)));
      const sceneEl = stage.querySelector('.v3-scene');
      if (sceneEl) sceneEl.setAttribute('data-shape', solution.shape || 'nexus');
      const coreEl = stage.querySelector('.v3-scene-core');
      if (coreEl) coreEl.textContent = solution.code;
      const titleEl = stage.querySelector('[data-goal-title]');
      if (titleEl) titleEl.textContent = solution.title;
      const copyEl = stage.querySelector('[data-goal-copy]');
      if (copyEl) copyEl.textContent = solution.copy;
      const exploreEl = stage.querySelector('[data-goal-explore]');
      if (exploreEl) {
        exploreEl.href = solution.href;
        exploreEl.textContent = solution.label;
      }
      const contactEl = stage.querySelector('[data-goal-contact]');
      if (contactEl) {
        contactEl.href = solution.primaryHref || `/contact?category=${key}#project-form`;
        if (solution.primaryLabel) contactEl.textContent = solution.primaryLabel;
      }
    };

    buttons.forEach((b) => listen(b, 'click', () => select(b.dataset.goal)));
    select(Object.keys(activeSolutions)[0] || 'ai');
  }

  return () => {
    resetTilt();
    cleanup.forEach((fn) => fn());
  };
}
