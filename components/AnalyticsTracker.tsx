'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

import { useAuthStore } from '@/store/authStore';

/**
 * Cookie-free page-view tracking for the admin "Site analytics" dashboard.
 * - visitor id: random, in localStorage (no personal data)
 * - session id: in sessionStorage, renewed after 30 min of inactivity
 * - page view on every navigation, heartbeat every 30 s while the tab is visible
 */
const VISITOR_KEY = 'kbee-vid';
const SESSION_KEY = 'kbee-sid';
const SESSION_IDLE_MS = 30 * 60 * 1000;
const PING_MS = 30 * 1000;

function rid() {
  try {
    return crypto.randomUUID().replace(/-/g, '');
  } catch {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}

function visitorId(): { id: string; returning: boolean } {
  try {
    const existing = localStorage.getItem(VISITOR_KEY);
    if (existing) return { id: existing, returning: true };
    const id = rid();
    localStorage.setItem(VISITOR_KEY, id);
    return { id, returning: false };
  } catch {
    return { id: rid(), returning: false };
  }
}

/** Returns the session id and whether it was just started. */
function sessionId(): { id: string; fresh: boolean } {
  const now = Date.now();
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const { id, at } = JSON.parse(raw);
      if (id && now - at < SESSION_IDLE_MS) {
        sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, at: now }));
        return { id, fresh: false };
      }
    }
    const id = rid();
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ id, at: now }));
    return { id, fresh: true };
  } catch {
    return { id: rid(), fresh: true };
  }
}

function send(payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  try {
    if (navigator.sendBeacon && navigator.sendBeacon('/api/collect', new Blob([body], { type: 'application/json' }))) return;
  } catch {}
  fetch('/api/collect', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {});
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const signedIn = useAuthStore((s) => Boolean(s.user));
  const pathRef = useRef('/');
  const authRef = useRef(signedIn);
  useEffect(() => {
    authRef.current = signedIn;
  }, [signedIn]);

  // page view on each navigation
  useEffect(() => {
    if (!pathname || pathname.startsWith('/__/')) return;
    const q = pathname === '/search' ? searchParams.get('q') : null;
    const path = q ? `${pathname}?q=${encodeURIComponent(q)}` : pathname;
    pathRef.current = path;
    const v = visitorId();
    const s = sessionId();
    // wait a tick so the new page's <title> is in place
    const t = window.setTimeout(() => {
      send({
        t: 'pv',
        vid: v.id,
        sid: s.id,
        path,
        title: document.title.slice(0, 200),
        ref: s.fresh ? document.referrer : '',
        utm: s.fresh ? new URLSearchParams(window.location.search).get('utm_source') || '' : '',
        w: window.innerWidth,
        returning: v.returning,
        auth: authRef.current,
      });
    }, 300);
    return () => window.clearTimeout(t);
  }, [pathname, searchParams]);

  // heartbeat while the tab is visible, so "active right now" stays accurate
  useEffect(() => {
    const ping = () => {
      if (document.visibilityState !== 'visible') return;
      const v = visitorId();
      const s = sessionId();
      send({ t: s.fresh ? 'pv' : 'ping', vid: v.id, sid: s.id, path: pathRef.current, w: window.innerWidth, auth: authRef.current, title: document.title.slice(0, 200) });
    };
    const id = window.setInterval(ping, PING_MS);
    document.addEventListener('visibilitychange', ping);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', ping);
    };
  }, []);

  return null;
}
