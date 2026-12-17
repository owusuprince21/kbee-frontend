'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Phone, Truck, X } from 'lucide-react';

import { useHydrated } from '@/hooks/useHydrated';

const KEY = 'kbee-announcement-dismissed-v1';
const PHONE = '+233 24 814 7215';

/** Slim bar above the header. Dismissible; stays dismissed for the browser session. */
export default function AnnouncementBar() {
  const hydrated = useHydrated();
  const [dismissed, setDismissed] = useState(false);

  let storedDismissed = false;
  if (hydrated) {
    try {
      storedDismissed = sessionStorage.getItem(KEY) === '1';
    } catch {}
  }
  if (!hydrated || dismissed || storedDismissed) return null;

  return (
    <div className="relative bg-slate-950 text-xs text-slate-200 dark:bg-brand dark:text-white">
      <div className="container flex items-center justify-center gap-4 py-2 pr-10 text-center sm:gap-8">
        <span className="inline-flex items-center gap-1.5">
          <Truck className="h-3.5 w-3.5 shrink-0" />
          <span>Nationwide delivery across Ghana</span>
        </span>
        <a href={`tel:${PHONE.replace(/\s/g, '')}`} className="hidden items-center gap-1.5 hover:underline sm:inline-flex">
          <Phone className="h-3.5 w-3.5" />
          {PHONE}
        </a>
        <Link href="/shop" className="hidden font-semibold underline-offset-2 hover:underline md:inline">
          Shop the latest deals →
        </Link>
      </div>
      <button
        type="button"
        aria-label="Dismiss announcement"
        onClick={() => {
          setDismissed(true);
          try {
            sessionStorage.setItem(KEY, '1');
          } catch {}
        }}
        className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full hover:bg-white/15"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
