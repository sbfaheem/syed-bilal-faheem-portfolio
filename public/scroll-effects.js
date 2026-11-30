import { initSpatialExperience } from './spatial-experience.js';
import { initNextGeneration } from './next-generation.js';

const controllerKey = '__portfolioScrollController';

export function initPortfolioScroll() {
  if (typeof window === 'undefined') return undefined;
  const header = document.querySelector('.site-header');
  const previous = window[controllerKey];
  if (previous?.header === header && header) return previous.destroy;
  previous?.destroy();
  if (!header) return undefined;

  const destroyNextGeneration = initNextGeneration(header);
  const destroySpatial = initSpatialExperience(document.querySelector('main'));

  const removers = [];
  const listen = (target, name, handler, options) => {
    target?.addEventListener(name, handler, options);
    removers.push(() => target?.removeEventListener(name, handler, options));
  };

  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const lowMotion = () => preference.matches || document.body.classList.contains('modern-motion-off');
  const cleanPath = (path) => path.replace(/\/+$/, '') || '/';

  // Full-screen Menu Overlay Controls
  const menuBtn = header.querySelector('.menu-pill');
  const overlay = document.getElementById('site-menu-overlay');
  const closeBtn = overlay?.querySelector('.menu-close-pill');
  const overlayLinks = [...(overlay?.querySelectorAll('a[href]') || [])];

  const setMenuOpen = (open) => {
    if (!overlay) return;
    overlay.classList.toggle('is-open', open);
    overlay.setAttribute('aria-hidden', String(!open));
    menuBtn?.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      closeBtn?.focus({ preventScroll: true });
    } else {
      menuBtn?.focus({ preventScroll: true });
    }
  };

  if (menuBtn && overlay) {
    listen(menuBtn, 'click', () => setMenuOpen(!overlay.classList.contains('is-open')));
    if (closeBtn) listen(closeBtn, 'click', () => setMenuOpen(false));
    overlayLinks.forEach((link) => {
      listen(link, 'click', () => setMenuOpen(false));
    });
    listen(document, 'keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
        setMenuOpen(false);
      }
    });
  }

  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const isTouch = matchMedia('(pointer: coarse)').matches;

  // Desktop custom cursor ring: hidden until first pointermove, never stuck in top-left
  let cursorEl = null;
  let cursorRaf = 0;
  let cursorShown = false;
  let cx = -999;
  let cy = -999;
  let tx = -999;
  let ty = -999;

  if (finePointer.matches && !isTouch) {
    cursorEl = document.createElement('div');
    cursorEl.className = 'canyon-cursor is-active';
    cursorEl.setAttribute('aria-hidden', 'true');
    document.body.append(cursorEl);

    const tickCursor = () => {
      cursorRaf = 0;
      if (!cursorEl || lowMotion()) {
        if (cursorEl) cursorEl.style.opacity = '0';
        return;
      }
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      cursorEl.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      if (Math.abs(tx - cx) > 0.2 || Math.abs(ty - cy) > 0.2) {
        cursorRaf = requestAnimationFrame(tickCursor);
      }
    };

    listen(document, 'pointermove', (e) => {
      if (e.pointerType === 'touch' || lowMotion() || !cursorEl) return;
      tx = e.clientX;
      ty = e.clientY;
      if (!cursorShown) {
        cx = tx;
        cy = ty;
        cursorShown = true;
      }
      cursorEl.style.opacity = '1';
      const hoverTarget = e.target instanceof Element
        ? e.target.closest('a, button, .home-featured-card, .project-card, summary')
        : null;
      cursorEl.classList.toggle('is-hover-interactive', Boolean(hoverTarget));
      if (!cursorRaf) cursorRaf = requestAnimationFrame(tickCursor);
    }, { passive: true });

    listen(document, 'pointerleave', () => {
      if (cursorEl) cursorEl.style.opacity = '0';
    });
  }

  // Smooth anchor scrolling via Lenis when available
  const hashTarget = (hash) => {
    try {
      const id = decodeURIComponent(hash.replace(/^#/, ''));
      return id ? document.getElementById(id) : null;
    } catch { return null; }
  };

  listen(document, 'click', (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const url = new URL(link.href, window.location.origin);
    if (url.origin !== location.origin || url.search !== location.search) return;
    if (cleanPath(url.pathname) !== cleanPath(location.pathname)) return;
    const target = url.hash ? hashTarget(url.hash) : (url.pathname === '/' ? document.body : null);
    if (!target) return;

    event.preventDefault();
    if (url.hash && location.hash !== url.hash) {
      history.pushState(history.state, '', url.hash);
    }

    if (window.__lenis && !lowMotion()) {
      window.__lenis.scrollTo(target === document.body ? 0 : target, { offset: -72, duration: 1.1 });
    } else {
      const y = target === document.body ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - 84);
      window.scrollTo({ top: y, behavior: lowMotion() ? 'instant' : 'smooth' });
    }

    if (target !== document.body) {
      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
        target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
      }
      target.focus({ preventScroll: true });
    }
  });

  // Soft Reveal Observer (enters from below with mask/blur-in; GSAP handles .beat-title / .beat-body beats)
  const reveals = [...document.querySelectorAll('.reveal')].filter(
    (el) => !el.classList.contains('beat-title') && !el.closest('.beat-title, .beat-body')
  );
  let revealObserver = null;

  const showAll = () => {
    reveals.forEach((el) => el.classList.remove('is-hidden-reveal'));
  };

  if ('IntersectionObserver' in window && !lowMotion()) {
    reveals.forEach((el) => {
      if (el.getBoundingClientRect().top >= window.innerHeight * 0.92) {
        el.classList.add('is-hidden-reveal');
      }
    });

    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-hidden-reveal');
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
    );
    reveals.forEach((el) => revealObserver.observe(el));
  }

  listen(preference, 'change', () => {
    if (lowMotion()) showAll();
  });

  const bodyObs = new MutationObserver(() => {
    if (lowMotion()) showAll();
  });
  bodyObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  const destroy = () => {
    destroySpatial();
    destroyNextGeneration();
    if (cursorRaf) cancelAnimationFrame(cursorRaf);
    cursorEl?.remove();
    revealObserver?.disconnect();
    bodyObs.disconnect();
    showAll();
    document.body.style.overflow = '';
    removers.forEach((fn) => fn());
    if (window[controllerKey]?.destroy === destroy) delete window[controllerKey];
  };

  window[controllerKey] = { header, destroy };
  return destroy;
}
