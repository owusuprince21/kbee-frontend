'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Rocket } from 'lucide-react';

import type { HeroSlide } from '@/lib/api/types';
import { formatGHS } from '@/lib/currencyformat';

const INTERVAL = 6500;

const norm = (u?: string | null) => (u ? (u.startsWith('http://') ? u.replace(/^http:\/\//, 'https://') : u) : '');
const external = (href: string) => /^https?:\/\//i.test(href);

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

function ProductSlide({ slide, active, first }: { slide: HeroSlide; active: boolean; first: boolean }) {
  const price = Number(slide.price);
  const disc = slide.discount_price != null ? Number(slide.discount_price) : NaN;
  const hasDisc = Number.isFinite(disc) && disc < price;
  const img = norm(slide.image_url) || '/placeholder.png';

  return (
    <div className="container grid h-full content-start items-center gap-6 pb-16 pt-10 md:grid-cols-2 md:content-center md:gap-10 md:py-0">
      <div className={`text-center md:pl-10 ${active ? 'animate-fade-up' : ''}`}>
        {slide.badge ? (
          <p className="mb-3 inline-flex items-center gap-2 text-sm font-semibold text-info md:text-base">
            <Rocket className="h-5 w-5 -rotate-12 animate-bounce text-brand-ink" />
            {slide.badge}
          </p>
        ) : null}
        <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">{slide.title}</h1>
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

      <div className="relative mx-auto h-64 w-full max-w-md sm:h-80 md:h-[420px] md:max-w-none">
        {/* moving shapes behind the product */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <span className="absolute left-[4%] top-[2%] h-[46%] w-[46%] rounded-full bg-brand animate-blob1" />
          <span className="absolute bottom-[4%] right-[2%] h-[38%] w-[38%] rounded-full bg-[#0b0b0c] animate-blob2" />
          <span className="absolute bottom-[10%] left-[12%] h-[20%] w-[20%] rounded-full bg-amber-300 animate-blob3" />
          <span className="absolute left-[6%] top-[6%] h-[88%] w-[88%] rounded-full border-2 border-dashed border-brand/60 animate-[spin_40s_linear_infinite]" />
        </div>
        <Image
          src={img}
          alt={slide.title}
          fill
          priority={first}
          sizes="(max-width: 768px) 90vw, 45vw"
          className={`relative z-10 object-contain drop-shadow-2xl ${active ? 'animate-pop' : ''}`}
        />
      </div>
    </div>
  );
}

function PromoSlide({ slide, active, first }: { slide: HeroSlide; active: boolean; first: boolean }) {
  const img = norm(slide.image_url);
  return (
    <div className="relative h-full">
      {img ? <Image src={img} alt="" fill priority={first} sizes="100vw" className={`object-cover ${active ? 'animate-kenburns' : ''}`} /> : null}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/10" />
      <div className="container relative flex h-full items-center py-10">
        <div className={`max-w-xl text-white md:max-w-2xl md:pl-10 ${active ? 'animate-fade-up' : ''}`}>
          {slide.badge ? (
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-semibold backdrop-blur">
              <Rocket className="h-4 w-4 -rotate-12 animate-bounce text-brand" />
              {slide.badge}
            </p>
          ) : null}
          <h1 className="text-balance text-3xl font-extrabold leading-tight tracking-tight drop-shadow sm:text-4xl md:text-6xl">{slide.title}</h1>
          {slide.subtitle ? <p className="mt-4 line-clamp-3 max-w-lg text-sm text-slate-200 md:text-lg">{slide.subtitle}</p> : null}
          <Cta
            slide={slide}
            className="mt-7 inline-flex items-center gap-3 rounded-full bg-brand px-8 py-3.5 text-base font-semibold text-brand-foreground shadow-lg transition hover:scale-[1.03] active:scale-95 [&>svg]:text-brand-foreground"
          />
        </div>
      </div>
    </div>
  );
}

export default function HeroSlider({ slides, loading }: { slides: HeroSlide[]; loading?: boolean }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = slides.length;
  const active = count ? index % count : 0;

  const go = useCallback((n: number) => setIndex((n + count) % Math.max(count, 1)), [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => clearInterval(id);
  }, [count, paused, active]);

  if (loading && !count) {
    return (
      <section className="bg-gradient-to-br from-[#fffbea] via-[#f7f6f1] to-[#f2f1ec]">
        <div className="container grid min-h-[520px] items-center gap-8 py-10 md:grid-cols-2">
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

  return (
    <section
      className="group relative isolate overflow-hidden bg-gradient-to-br from-[#fffbea] via-[#f7f6f1] to-[#f2f1ec]"
      aria-roledescription="carousel"
      aria-label="Featured offers"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
        touchX.current = null;
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(active + 1);
        if (e.key === 'ArrowLeft') go(active - 1);
      }}
    >
      {/* animated background: drifting soft orbs + faint dot grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <span className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-brand/30 blur-3xl animate-drift" />
        <span className="absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-amber-200/50 blur-3xl animate-drift-slow" />
        <span className="absolute right-[-6rem] top-10 h-72 w-72 rounded-full bg-[#0b0b0c]/10 blur-3xl animate-drift" />
        <span className="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#0b0b0c22_1px,transparent_1px)] [background-size:22px_22px]" />
      </div>
      <div className="relative min-h-[700px] sm:min-h-[660px] md:h-[540px] md:min-h-0">
        {slides.map((s, i) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== active}
            className={`absolute inset-0 transition-opacity duration-700 ${i === active ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'}`}
          >
            {s.kind === 'promo' ? <PromoSlide slide={s} active={i === active} first={i === 0} /> : <ProductSlide slide={s} active={i === active} first={i === 0} />}
          </div>
        ))}
      </div>

      {count > 1 ? (
        <>
          <button
            onClick={() => go(active - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#0b0b0c]/85 text-white shadow transition hover:bg-brand hover:text-brand-foreground sm:grid md:left-6"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <button
            onClick={() => go(active + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#0b0b0c]/85 text-white shadow transition hover:bg-brand hover:text-brand-foreground sm:grid md:right-6"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
          <div className="absolute inset-x-0 bottom-4 z-20 flex justify-center gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setIndex(i)}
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
