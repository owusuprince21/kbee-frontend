'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';

const MAX = 4;
const CLICK_ZOOM = 2.5;

type Pt = { x: number; y: number };

/**
 * Full-screen product image viewer.
 * Desktop: click to zoom where you click, then move the mouse to look around; +/- buttons; arrows / Esc.
 * Phones: pinch or double-tap to zoom, drag to move around, swipe left/right for the next photo.
 */
export default function ImageLightbox({
  images,
  index,
  alt,
  onIndex,
  onClose,
}: {
  images: string[];
  index: number;
  alt: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState<Pt>({ x: 0, y: 0 });
  const [animate, setAnimate] = useState(true);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<{ dist: number; scale: number; start: Pt; pan: Pt; moved: boolean; t: number } | null>(null);
  const lastTap = useRef<{ t: number; p: Pt } | null>(null);
  const count = images.length;

  const reset = useCallback(() => {
    setAnimate(true);
    setScale(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const go = useCallback(
    (d: number) => {
      if (count < 2) return;
      reset();
      onIndex((index + d + count) % count);
    },
    [count, index, onIndex, reset]
  );

  // keep the zoomed image inside the stage
  const clamp = useCallback((p: Pt, s: number): Pt => {
    const el = stageRef.current;
    if (!el || s <= 1) return { x: 0, y: 0 };
    const mx = (el.clientWidth * (s - 1)) / 2;
    const my = (el.clientHeight * (s - 1)) / 2;
    return { x: Math.max(-mx, Math.min(mx, p.x)), y: Math.max(-my, Math.min(my, p.y)) };
  }, []);

  // zoom to s keeping the point under (cx, cy) (stage coordinates) in place
  const zoomAt = useCallback(
    (s: number, cx: number, cy: number, from = { scale, pan }) => {
      const el = stageRef.current;
      if (!el) return;
      const next = Math.max(1, Math.min(MAX, s));
      const ox = cx - el.clientWidth / 2;
      const oy = cy - el.clientHeight / 2;
      const k = next / from.scale;
      setScale(next);
      setPan(clamp({ x: ox - (ox - from.pan.x) * k, y: oy - (oy - from.pan.y) * k }, next));
    },
    [clamp, pan, scale]
  );

  // keyboard + lock page scroll while open
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === '+' || e.key === '=') setScale((s) => Math.min(MAX, s + 0.5));
      if (e.key === '-') reset();
    };
    window.addEventListener('keydown', onKey);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      html.style.overflow = prev;
    };
  }, [go, onClose, reset]);

  const local = (e: { clientX: number; clientY: number }): Pt => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, local(e));
    const pts = [...pointers.current.values()];
    setAnimate(false);
    if (pts.length === 2) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      gesture.current = { dist, scale, start: pts[0], pan, moved: true, t: Date.now() };
    } else {
      gesture.current = { dist: 0, scale, start: pts[0], pan, moved: false, t: Date.now() };
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = local(e);
    // desktop hover-pan while zoomed with the mouse (no button held)
    if (e.pointerType === 'mouse' && !pointers.current.size) {
      if (scale > 1 && stageRef.current) {
        const el = stageRef.current;
        setAnimate(false);
        setPan(clamp({ x: -(p.x - el.clientWidth / 2) * (scale - 1), y: -(p.y - el.clientHeight / 2) * (scale - 1) }, scale));
      }
      return;
    }
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, p);
    const pts = [...pointers.current.values()];
    const g = gesture.current;
    if (pts.length === 2 && g.dist) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const mid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
      zoomAt((g.scale * dist) / g.dist, mid.x, mid.y, { scale: g.scale, pan: g.pan });
      return;
    }
    const dx = p.x - g.start.x;
    const dy = p.y - g.start.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) g.moved = true;
    if (scale > 1 && e.pointerType !== 'mouse') {
      setPan(clamp({ x: g.pan.x + dx, y: g.pan.y + dy }, scale));
    } else if (scale === 1 && e.pointerType !== 'mouse') {
      setPan({ x: dx, y: 0 }); // swipe preview
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const p = local(e);
    const g = gesture.current;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size) return; // still pinching with the other finger
    gesture.current = null;
    setAnimate(true);
    if (!g) return;

    if (e.pointerType === 'mouse') {
      if (!g.moved) {
        if (scale > 1) reset();
        else {
          const el = stageRef.current!;
          setScale(CLICK_ZOOM);
          setPan(clamp({ x: -(p.x - el.clientWidth / 2) * (CLICK_ZOOM - 1), y: -(p.y - el.clientHeight / 2) * (CLICK_ZOOM - 1) }, CLICK_ZOOM));
        }
      }
      return;
    }

    // touch
    if (scale === 1) {
      const dx = p.x - g.start.x;
      setPan({ x: 0, y: 0 });
      if (Math.abs(dx) > 60) return go(dx < 0 ? 1 : -1);
    }
    if (!g.moved && Date.now() - g.t < 300) {
      const prevTap = lastTap.current;
      if (prevTap && Date.now() - prevTap.t < 300 && Math.hypot(prevTap.p.x - p.x, prevTap.p.y - p.y) < 40) {
        lastTap.current = null;
        if (scale > 1) reset();
        else zoomAt(CLICK_ZOOM, p.x, p.y, { scale: 1, pan: { x: 0, y: 0 } });
        return;
      }
      lastTap.current = { t: Date.now(), p };
    }
    if (scale < 1.05) reset();
  };

  const zoomBy = (d: number) => {
    const el = stageRef.current;
    if (!el) return;
    setAnimate(true);
    const next = scale + d;
    if (next <= 1) return reset();
    zoomAt(next, el.clientWidth / 2, el.clientHeight / 2);
  };

  if (typeof document === 'undefined') return null;

  const btn = 'grid h-11 w-11 place-items-center rounded-full bg-white text-foreground shadow-md ring-1 ring-black/5 transition hover:bg-brand hover:text-brand-foreground disabled:opacity-40';

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`${alt}: images`} className="fixed inset-0 z-[100] flex flex-col bg-[#f7f7f5] animate-fade-in">
      {/* top bar */}
      <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-5">
        <p className="min-w-0 truncate text-sm font-medium text-muted-foreground">
          <span className="font-bold text-foreground">{index + 1}</span> / {count}
          <span className="ml-3 hidden sm:inline">{alt}</span>
        </p>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => zoomBy(-0.75)} disabled={scale <= 1} aria-label="Zoom out" className={btn}>
            <Minus className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => zoomBy(0.75)} disabled={scale >= MAX} aria-label="Zoom in" className={btn}>
            <Plus className="h-5 w-5" />
          </button>
          <button type="button" onClick={onClose} aria-label="Close" autoFocus className="grid h-11 w-11 place-items-center rounded-full bg-[#0b0b0c] text-white shadow-md transition hover:bg-brand hover:text-brand-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* image stage */}
      <div className="relative min-h-0 flex-1">
        <div
          ref={stageRef}
          className={`absolute inset-0 touch-none select-none overflow-hidden ${scale > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={(e) => {
            if (!e.ctrlKey && !e.metaKey && scale === 1) return; // plain scroll on desktop does nothing
            const p = local(e);
            setAnimate(false);
            zoomAt(scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15), p.x, p.y);
          }}
        >
          <div
            className="absolute inset-4 sm:inset-8"
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})`,
              transition: animate ? 'transform 220ms ease-out' : 'none',
              willChange: 'transform',
            }}
          >
            <Image key={images[index]} src={images[index]} alt={`${alt}: image ${index + 1}`} fill priority sizes="100vw" quality={90} draggable={false} className="pointer-events-none object-contain" />
          </div>
        </div>

        {count > 1 ? (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous image" className={`${btn} absolute left-3 top-1/2 -translate-y-1/2 sm:left-5`}>
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next image" className={`${btn} absolute right-3 top-1/2 -translate-y-1/2 sm:right-5`}>
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        ) : null}

        <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-muted-foreground">
          <span className="hidden sm:inline">{scale > 1 ? 'Move the mouse to look around · click to zoom out' : 'Click the photo to zoom'}</span>
          <span className="sm:hidden">{scale > 1 ? 'Drag to move · double-tap to zoom out' : 'Pinch or double-tap to zoom · swipe for more'}</span>
        </p>
      </div>

      {/* thumbnails */}
      {count > 1 ? (
        <div className="no-scrollbar flex justify-start gap-2 overflow-x-auto px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2 sm:justify-center sm:px-5">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => {
                reset();
                onIndex(i);
              }}
              aria-label={`Show image ${i + 1}`}
              aria-current={i === index}
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-white transition sm:h-16 sm:w-16 ${i === index ? 'ring-2 ring-brand' : 'opacity-70 ring-1 ring-black/10 hover:opacity-100'}`}
            >
              <Image src={src} alt="" fill sizes="64px" className="object-contain p-1" />
            </button>
          ))}
        </div>
      ) : null}
    </div>,
    document.body
  );
}
