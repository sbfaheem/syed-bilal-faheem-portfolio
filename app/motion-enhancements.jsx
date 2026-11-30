'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initPortfolioScroll } from '../public/scroll-effects.js';

const CanyonDescent = dynamic(() => import('./canyon-descent'), {
  ssr: false
});

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
}

export default function MotionEnhancements() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis = null;
    let tickerFn = null;
    let scrollTriggerInstance = null;
    const beatTriggers = [];

    const syncProgress = (progress) => {
      window.__canyonScrollTarget = Math.max(0, Math.min(1, progress));
      window.dispatchEvent(new CustomEvent('canyon:scroll-progress'));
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

        // Above-the-fold Hero or reduced motion stays crisp & visible immediately
        if (reduced || section.id === 'hero') {
          gsap.set(targets, { opacity: 1, y: 0, filter: 'blur(0px)', clearProps: 'transform,filter' });
          return;
        }

        const rect = section.getBoundingClientRect();
        const inView = rect.top < window.innerHeight * 0.9 && rect.bottom > window.innerHeight * 0.08;
        if (!inView && rect.top >= window.innerHeight * 0.9) {
          gsap.set(targets, { opacity: 0, y: 24, filter: 'blur(6px)' });
        } else {
          gsap.set(targets, { opacity: 1, y: 0, filter: 'blur(0px)' });
        }

        const st = ScrollTrigger.create({
          trigger: section,
          start: 'top 88%',
          end: 'bottom 8%',
          onEnter: () => {
            gsap.fromTo(
              targets,
              { opacity: 0, y: 24, filter: 'blur(6px)' },
              {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                duration: 0.9,
                ease: 'power3.out',
                stagger: 0.08,
                overwrite: true
              }
            );
          },
          onEnterBack: () => {
            gsap.fromTo(
              targets,
              { opacity: 0.2, y: -16, filter: 'blur(4px)' },
              {
                opacity: 1,
                y: 0,
                filter: 'blur(0px)',
                duration: 0.75,
                ease: 'power3.out',
                stagger: 0.08,
                overwrite: true
              }
            );
          },
          onLeave: () => {
            gsap.to(targets, {
              opacity: 0.14,
              y: -18,
              filter: 'blur(4px)',
              duration: 0.45,
              ease: 'power2.in',
              overwrite: true
            });
          },
          onLeaveBack: () => {
            gsap.to(targets, {
              opacity: 0,
              y: 24,
              filter: 'blur(6px)',
              duration: 0.45,
              ease: 'power2.in',
              overwrite: true
            });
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
          scrub: 1,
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
          lerp: 0.085,
          wheelMultiplier: 0.9,
          smoothWheel: true,
          touchMultiplier: 1.2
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

    const refreshTriggers = () => {
      ScrollTrigger.refresh();
    };
    document.fonts?.ready.then(refreshTriggers);
    window.addEventListener('canyon:webgl-ready', refreshTriggers);
    window.addEventListener('portfolio:cms-ready', refreshTriggers);

    const onChange = () => setupScrollWiring();
    motionQuery.addEventListener('change', onChange);
    const classObserver = new MutationObserver(onChange);
    classObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => {
      window.removeEventListener('canyon:webgl-ready', refreshTriggers);
      window.removeEventListener('portfolio:cms-ready', refreshTriggers);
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
  }, [pathname]);

  return isAdmin ? null : <CanyonDescent />;
}
