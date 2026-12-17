'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import BrandLoader from '@/components/BrandLoader';

export default function GlobalRouteLoader() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const startTimer = useRef<number | null>(null);
  const safetyTimer = useRef<number | null>(null);


  const start = () => {
    if (startTimer.current != null) return;
    startTimer.current = window.setTimeout(() => setVisible(true), 180); // delay (ms)

    safetyTimer.current = window.setTimeout(stop, 4000);
  };

  const stop = () => {
    if (startTimer.current != null) {
      window.clearTimeout(startTimer.current);
      startTimer.current = null;
    }
    if (safetyTimer.current != null) {
      window.clearTimeout(safetyTimer.current);
      safetyTimer.current = null;
    }
    setVisible(false);
  };

 
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    
      let el = e.target as Element | null;
      while (el && el.tagName !== 'A') el = el.parentElement;
      if (!(el instanceof HTMLAnchorElement)) return;

      const href = el.getAttribute('href');
      if (!href || href.startsWith('#') || (el.target && el.target !== '_self')) return;


      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
      } catch {
        
      }

      start();
    };

    const onPopState = () => start();

    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onPopState);

    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);


  useEffect(() => {
    stop();
  
  }, [pathname, searchParams?.toString()]);

  if (!visible) return null;

  return <BrandLoader variant="overlay" message="Opening the page…" />;
}
