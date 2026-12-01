'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

export default function ClientScripts() {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');

  useEffect(() => {
    if (isAdmin) return;
    if (document.querySelector('[data-portfolio-script-loader]')) return;

    const behaviorScript = document.createElement('script');
    behaviorScript.src = '/script.js';
    behaviorScript.dataset.portfolioScriptLoader = 'behavior';
    document.body.append(behaviorScript);
  }, [isAdmin]);

  return null;
}
