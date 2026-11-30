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

    const syncProgress = (progress) => {
      window.__canyonScrollTarget = Math.max(0, Math.min(1, progress));
    };

    const setupScrollWiring = () => {
      const reduced =
        motionQuery.matches ||
        document.body.classList.contains('modern-motion-off');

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
          duration: 1.15,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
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

    const refreshTriggers = () => ScrollTrigger.refresh();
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
