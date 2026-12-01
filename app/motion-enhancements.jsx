'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

const CanyonDescent = dynamic(() => import('./canyon-descent'), {
  ssr: false
});

export default function MotionEnhancements() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  useEffect(() => {
    if (typeof window === 'undefined' || isAdmin) return undefined;

    let cancelled = false;
    let cleanupFn = null;

    Promise.all([
      import('gsap'),
      import('gsap/ScrollTrigger'),
      import('lenis'),
      import('../public/scroll-effects.js')
    ]).then(([{ gsap }, { ScrollTrigger }, { default: Lenis }, { initPortfolioScroll }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      let lenis = null;
      let tickerFn = null;
      let scrollTriggerInstance = null;
      const beatTriggers = [];

      const syncProgress = (progress) => {
        window.__canyonScrollTarget = Math.max(0, Math.min(1, progress));
      };

      const killBeats = () => {
        while (beatTriggers.length) {
          beatTriggers.pop()?.kill();
        }
      };

      const setupBeats = (reduced) => {
        killBeats();
        const sections = [...document.querySelectorAll('main .section-shell')];
        sections.forEach((section) => {
          const title = section.querySelector('.beat-title');
          const body = section.querySelector('.beat-body');
          const targets = [title, body].filter(Boolean);
          if (!targets.length) return;

          if (reduced || section.id === 'hero') {
            gsap.set(targets, { opacity: 1, y: 0, clearProps: 'transform' });
            return;
          }

          const rect = section.getBoundingClientRect();
          const inView = rect.top < window.innerHeight * 0.9 && rect.bottom > window.innerHeight * 0.08;
          if (!inView && rect.top >= window.innerHeight * 0.9) {
            gsap.set(targets, { opacity: 0, y: 24 });
          } else {
            gsap.set(targets, { opacity: 1, y: 0 });
          }

          const st = ScrollTrigger.create({
            trigger: section,
            start: 'top 92%',
            end: 'bottom top',
            onEnter: () => {
              gsap.fromTo(
                targets,
                { opacity: 0, y: 24 },
                { opacity: 1, y: 0, duration: 0.72, ease: 'power3.out', stagger: 0.08, overwrite: true }
              );
            },
            onEnterBack: () => {
              gsap.fromTo(
                targets,
                { opacity: 0.5, y: -12 },
                { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', stagger: 0.08, overwrite: true }
              );
            },
            onLeaveBack: () => {
              gsap.to(targets, { opacity: 0, y: 24, duration: 0.3, ease: 'power2.in', overwrite: true });
            }
          });

          beatTriggers.push(st);
        });
      };

      const setupScrollWiring = () => {
        const paused = document.body.classList.contains('modern-motion-off');
        const reduced = motionQuery.matches || paused;
        window.dispatchEvent(new CustomEvent('canyon:motion-toggle', { detail: { paused: reduced } }));

        if (!scrollTriggerInstance) {
          scrollTriggerInstance = ScrollTrigger.create({
            id: 'canyon-descent-driver',
            trigger: document.documentElement,
            start: 'top top',
            end: 'bottom bottom',
            scrub: true,
            onUpdate: (self) => syncProgress(self.progress)
          });
        }

        setupBeats(reduced);

        if (reduced) {
          if (lenis) {
            if (tickerFn) gsap.ticker.remove(tickerFn);
            lenis.destroy();
            lenis = null;
            tickerFn = null;
            window.__lenis = null;
          }
          return;
        }

        if (lenis) return;
        try {
          lenis = new Lenis({
            lerp: 0.11,
            wheelMultiplier: 1.0,
            smoothWheel: true,
            autoRaf: false
          });

          lenis.on('scroll', ScrollTrigger.update);
          tickerFn = (time) => lenis?.raf(time * 1000);
          gsap.ticker.add(tickerFn);
          gsap.ticker.lagSmoothing(0);
          window.__lenis = lenis;
        } catch (err) {
          console.warn('Lenis fallback to native scrolling:', err);
        }
      };

      setupScrollWiring();
      const cleanupPortfolio = initPortfolioScroll();

      const refreshTriggers = () => ScrollTrigger.refresh();
      document.fonts?.ready.then(refreshTriggers);
      window.addEventListener('canyon:webgl-ready', refreshTriggers);

      const onChange = () => setupScrollWiring();
      motionQuery.addEventListener('change', onChange);
      const classObserver = new MutationObserver(onChange);
      classObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

      cleanupFn = () => {
        window.removeEventListener('canyon:webgl-ready', refreshTriggers);
        motionQuery.removeEventListener('change', onChange);
        classObserver.disconnect();
        cleanupPortfolio?.();
        killBeats();
        if (tickerFn) gsap.ticker.remove(tickerFn);
        if (lenis) {
          lenis.destroy();
          window.__lenis = null;
        }
        scrollTriggerInstance?.kill();
        ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      };
    });

    return () => {
      cancelled = true;
      cleanupFn?.();
    };
  }, [pathname, isAdmin]);

  return isAdmin ? null : <CanyonDescent />;
}
