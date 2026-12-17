'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Rocket } from 'lucide-react';

import type { HeroSlide } from '@/lib/api/types';
import { formatGHS } from '@/lib/currencyformat';

const INTERVAL = 6500;
const SLIDE_MS = 900;
// ease-out like the reference carousel: quick start, long soft landing
const SLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

const norm = (u?: string | null) => (u ? (u.startsWith('http://') ? u.replace(/^http:\/\//, 'https://') : u) : '');
const external = (href: string) => /^https?:\/\//i.test(href);
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function Cta({ slide, className }: { slide: HeroSlide; className: string }) {
  const href = slide.cta_href || '/shop';
  const inner = (
    <>
      <ArrowRight className="h-5 w-5 text-brand-ink" />
      {slide.cta_label || 'Shop now'}
    </>
  );
  return external(href) ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}

/**
 * One layout for every banner (product or promo), as on the reference: text on the left,
 * the whole image on the right (never cropped), on the hero's light background.
 */
function Slide({ slide, active, first }: { slide: HeroSlide; active: boolean; first: boolean }) {
  const Heading = first ? 'h1' : 'h2'; // one h1 on the page: the first banner's title
  const price = Number(slide.price);
  const disc = slide.discount_price != null ? Number(slide.discount_price) : NaN;
  const hasDisc = Number.isFinite(disc) && disc < price;
  const img = norm(slide.image_url) || '/placeholder.png';
  const isProduct = slide.kind !== 'promo';

  return (
    <div className="container grid h-full content-start items-center gap-6 pb-16 pt-8 md:grid-cols-2 md:content-center md:gap-10 md:py-10">
      <div className={`order-last text-center md:order-none md:pl-10 ${active ? 'animate-fade-up' : ''}`}>
        {slide.badge ? (
          <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-info md:text-base">
            <Rocket className="h-5 w-5 -rotate-12 animate-bounce text-brand-ink" />
            {slide.badge}
          </p>
        ) : null}
        <Heading className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">{slide.title}</Heading>
        {slide.subtitle ? <p className="mx-auto mt-4 line-clamp-3 max-w-lg text-sm text-muted-foreground md:text-base">{slide.subtitle}</p> : null}
        {Number.isFinite(price) && price > 0 ? (
          <p className="mt-4 flex items-baseline justify-center gap-3">
            <span className="text-2xl font-bold text-success md:text-3xl">{formatGHS(hasDisc ? disc : price)}</span>
            {hasDisc ? <span className="text-base text-muted-foreground line-through">{formatGHS(price)}</span> : null}
          </p>
        ) : null}
        <Cta
          slide={slide}
          className="mt-6 inline-flex items-center gap-3 rounded-full bg-[#0b0b0c] px-8 py-3.5 text-base font-semibold text-white shadow-lg transition hover:scale-[1.03] hover:shadow-xl active:scale-95 [&>svg]:text-brand"
        />
      </div>

      <div className="relative mx-auto h-64 w-full max-w-md sm:h-80 md:h-[min(62vh,520px)] md:max-w-none">
        {/* three same-size circles on one spot behind the image; each drifts a little (reference style) */}
        <div aria-hidden className="pointer-events-none absolute right-[8%] top-[6%] h-36 w-36 sm:h-48 sm:w-48 md:right-[10%] md:top-[8%] md:h-56 md:w-56">
          <span className="absolute inset-0 rounded-full bg-[#0b0b0c] animate-blob1" />
          <span className="absolute inset-0 rounded-full bg-amber-500 animate-blob2" />
          <span className="absolute inset-0 rounded-full bg-brand animate-blob3" />
        </div>
        <div className={`absolute inset-0 z-10 ${isProduct ? 'rotate-6' : ''}`}>
          <Image
            src={img}
            alt={slide.title}
            fill
            priority={first}
            sizes="(max-width: 768px) 90vw, 45vw"
            className={`object-contain drop-shadow-2xl ${active ? 'animate-pop' : ''}`}
          />
        </div>
      </div>
    </div>
  );
}

export default function HeroSlider({ slides, loading }: { slides: HeroSlide[]; loading?: boolean }) {
  const count = slides.length;
  const loop = count > 1;
  // Track = [last clone, ...slides, first clone] so the next slide always comes in from the right.
  const track = loop ? [slides[count - 1], ...slides, slides[0]] : slides;
  const [pos, setPos] = useState(loop ? 1 : 0);
  const [animate, setAnimate] = useState(true);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState<number | null>(null);
  const moving = useRef(false);
  const touchX = useRef<number | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const active = loop ? (pos - 1 + count) % count : 0;

  const go = useCallback(
    (next: number) => {
      if (!loop || moving.current) return;
      moving.current = true;
      setAnimate(true);
      setPos(next);
    },
    [loop]
  );
  const step = useCallback((d: number) => go(pos + d), [go, pos]);

  // Landed on a clone: jump (without animation) to the real slide it copies.
  const onTransitionEnd = () => {
    moving.current = false;
    if (!loop) return;
    if (pos === count + 1 || pos === 0) {
      setAnimate(false);
      setPos(pos === 0 ? count : 1);
    }
  };
  // re-enable the transition on the frame after a jump
  useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  // keep the track consistent if the number of slides changes (reset during render, React's pattern)
  const [prevCount, setPrevCount] = useState(count);
  if (count !== prevCount) {
    setPrevCount(count);
    setAnimate(false);
    setPos(count > 1 ? 1 : 0);
  }
  useEffect(() => {
    moving.current = false;
  }, [count]);

  useEffect(() => {
    if (!loop || paused || dragX !== null) return;
    const id = setInterval(() => step(1), INTERVAL);
    return () => clearInterval(id);
  }, [loop, paused, dragX, step]);

  // Desktop: the hero ends exactly at the bottom of the screen (below the header and announcement bar).
  useIsoLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const fit = () => {
      const top = el.getBoundingClientRect().top + window.scrollY;
      el.style.setProperty('--hero-h', `${Math.max(480, Math.round(window.innerHeight - top))}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    const ro = new ResizeObserver(fit); // e.g. the announcement bar is dismissed
    ro.observe(document.body);
    return () => {
      window.removeEventListener('resize', fit);
      ro.disconnect();
    };
  }, [loading, count]);

  const height = 'min-h-[700px] sm:min-h-[660px] md:min-h-0 md:h-[var(--hero-h,640px)]';

  if (loading && !count) {
    return (
      <section ref={sectionRef} className={`bg-gradient-to-r from-slate-50 to-slate-100 ${height}`}>
        <div className="container grid h-full items-center gap-8 py-10 md:grid-cols-2">
          <div className="space-y-4">
            <div className="skeleton mx-auto h-5 w-40" />
            <div className="skeleton mx-auto h-14 w-full max-w-md" />
            <div className="skeleton mx-auto h-14 w-3/4 max-w-sm" />
            <div className="skeleton mx-auto h-12 w-44 rounded-full" />
          </div>
          <div className="skeleton mx-auto h-72 w-72 rounded-full" />
        </div>
      </section>
    );
  }
  if (!count) return null;

  const offset = `calc(${-pos * 100}% + ${dragX ?? 0}px)`;

  return (
    <section
      ref={sectionRef}
      className={`group relative overflow-hidden bg-gradient-to-r from-slate-50 to-slate-100 ${height}`}
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1);
        if (e.key === 'ArrowLeft') step(-1);
      }}
    >
      <div
        className="flex h-full touch-pan-y"
        style={{
          transform: `translate3d(${offset}, 0, 0)`,
          transition: animate && dragX === null ? `transform ${SLIDE_MS}ms ${SLIDE_EASE}` : 'none',
        }}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget) onTransitionEnd();
        }}
        onTouchStart={(e) => {
          if (!loop || moving.current) return;
          touchX.current = e.touches[0].clientX;
          setDragX(0);
        }}
        onTouchMove={(e) => {
          if (touchX.current == null) return;
          setDragX(e.touches[0].clientX - touchX.current);
        }}
        onTouchEnd={() => {
          if (touchX.current == null) return;
          const dx = dragX ?? 0;
          touchX.current = null;
          setDragX(null);
          if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
        }}
      >
        {track.map((s, i) => {
          const real = loop ? (i - 1 + count) % count : i;
          const clone = loop && (i === 0 || i === track.length - 1);
          return (
            <div
              key={`${s.id}-${i}`}
              role={clone ? undefined : 'group'}
              aria-roledescription={clone ? undefined : 'slide'}
              aria-label={clone ? undefined : `${real + 1} of ${count}`}
              aria-hidden={clone || real !== active}
              className="h-full w-full shrink-0"
            >
              <Slide slide={s} active={real === active} first={real === 0 && !clone} />
            </div>
          );
        })}
      </div>

      {loop ? (
        <>
          <button
            onClick={() => step(-1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#0b0b0c]/85 text-white shadow transition hover:bg-brand hover:text-brand-foreground sm:grid md:left-6"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => step(1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#0b0b0c]/85 text-white shadow transition hover:bg-brand hover:text-brand-foreground sm:grid md:right-6"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => go(i + 1)}
                aria-label={`Go to slide ${i + 1}`}
                aria-current={i === active}
                className={`h-2 rounded-full transition-all ${i === active ? 'w-7 bg-[#0b0b0c] ring-2 ring-brand' : 'w-2 bg-foreground/30 hover:bg-foreground/50'}`}
              />
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
