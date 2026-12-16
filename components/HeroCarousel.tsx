'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { HeroSlide } from '@/lib/api/types';
import { formatGHS } from '@/lib/currencyformat';

interface HeroCarouselProps {
  slides: HeroSlide[];
}

function normalizeUrl(u?: string | null) {
  if (!u) return '';
  return u.startsWith('http://') ? u.replace(/^http:\/\//, 'https://') : u;
}

function isExternal(href: string) {
  return /^https?:\/\//i.test(href);
}

function CtaButton({ slide }: { slide: HeroSlide }) {
  const className =
    'mt-3 h-9 px-4 text-xs bg-amber-600 text-white hover:bg-amber-700 sm:mt-4 sm:h-10 sm:px-6 sm:text-sm md:mt-6 md:h-12 md:px-8 md:text-lg';
  const href = slide.cta_href || '/shop';
  return (
    <Button asChild className={className}>
      {isExternal(href) ? (
        <a href={href} target="_blank" rel="noopener noreferrer">{slide.cta_label || 'Shop Now'}</a>
      ) : (
        <Link href={href} prefetch>{slide.cta_label || 'Shop Now'}</Link>
      )}
    </Button>
  );
}

const clamp = (lines: number) => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical' as const,
  overflow: 'hidden',
});

function PriceBlock({ slide }: { slide: HeroSlide }) {
  const price = Number(slide.price);
  if (!Number.isFinite(price) || price <= 0) return null;
  const discount = slide.discount_price != null ? Number(slide.discount_price) : undefined;
  const hasDiscount = typeof discount === 'number' && !Number.isNaN(discount) && discount < price;
  const percent = hasDiscount ? Math.round(((price - discount!) / price) * 100) : 0;

  return (
    <div className="mt-2 sm:mt-3 flex flex-col items-start gap-1">
      {hasDiscount ? (
        <>
          <span className="text-xs text-gray-300 line-through sm:text-sm md:text-lg">{formatGHS(price)}</span>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-amber-500 sm:text-2xl md:text-4xl">{formatGHS(discount!)}</span>
            {percent > 0 && (
              <span className="hidden rounded bg-red-100 px-2 py-0.5 text-sm font-semibold text-red-700 md:inline-flex">
                {percent}% OFF
              </span>
            )}
          </div>
        </>
      ) : (
        <span className="text-xl font-bold text-amber-500 sm:text-2xl md:text-4xl">{formatGHS(price)}</span>
      )}
    </div>
  );
}

/** Featured product: text + price on the left, product photo on the right. */
function ProductSlide({ slide }: { slide: HeroSlide }) {
  const imgSrc = normalizeUrl(slide.image_url) || '/placeholder.png';
  return (
    <div className="absolute inset-0 z-20 flex items-center">
      <div className="container mx-auto h-full px-3 sm:px-4">
        <div className="grid h-full grid-cols-2 items-center gap-3 sm:gap-5 md:gap-8">
          <div className="text-white">
            <h1
              className="line-clamp-2 pb-px text-lg font-bold leading-[1.2] tracking-tight sm:text-2xl md:text-5xl md:leading-tight"
              style={clamp(2)}
              title={slide.title}
            >
              {slide.title}
            </h1>
            {slide.subtitle ? (
              <p className="mt-2 line-clamp-3 text-xs text-gray-300 sm:text-sm md:text-lg" style={clamp(3)} title={slide.subtitle}>
                {slide.subtitle}
              </p>
            ) : null}
            <PriceBlock slide={slide} />
            <CtaButton slide={slide} />
          </div>
          <div className="relative h-56 sm:h-72 md:h-[430px]">
            <div className="absolute -inset-x-6 inset-y-0 sm:-inset-x-8 md:-inset-x-12">
              <Image
                src={imgSrc}
                alt={slide.title}
                fill
                priority
                className="scale-125 object-contain drop-shadow-2xl sm:scale-125 md:scale-110"
                sizes="50vw"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Promo banner: full-width image with the message over a dark gradient. */
function PromoSlide({ slide }: { slide: HeroSlide }) {
  const imgSrc = normalizeUrl(slide.image_url);
  return (
    <>
      {imgSrc ? (
        <Image src={imgSrc} alt={slide.title} fill priority className="object-cover" sizes="100vw" />
      ) : null}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/45 to-transparent" />
      <div className="absolute inset-0 z-20 flex items-center">
        <div className="container mx-auto px-5 sm:px-8">
          <div className="max-w-[85%] text-white sm:max-w-xl md:max-w-2xl">
            <h1
              className="pb-px text-2xl font-bold leading-[1.15] tracking-tight drop-shadow sm:text-3xl md:text-6xl"
              style={clamp(3)}
              title={slide.title}
            >
              {slide.title}
            </h1>
            {slide.subtitle ? (
              <p className="mt-3 text-sm text-gray-200 drop-shadow sm:text-base md:text-xl" style={clamp(3)}>
                {slide.subtitle}
              </p>
            ) : null}
            <CtaButton slide={slide} />
          </div>
        </div>
      </div>
    </>
  );
}

export default function HeroCarousel({ slides }: HeroCarouselProps) {
  const [mounted, setMounted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => setCurrentIndex((p) => (p + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [slides.length]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    slides.forEach((slide) => {
      const src = normalizeUrl(slide.image_url);
      if (!src) return;
      const img = new window.Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, [slides]);

  if (!mounted || !slides.length) return null;

  // Stay valid if the slide list shrinks
  const activeIndex = currentIndex % slides.length;
  const slide = slides[activeIndex];
  const goToPrevious = () => setCurrentIndex((p) => (p - 1 + slides.length) % slides.length);
  const goToNext = () => setCurrentIndex((p) => (p + 1) % slides.length);

  return (
    <div className="group relative h-[340px] sm:h-[380px] md:h-[500px] overflow-hidden bg-gradient-to-r from-gray-900 to-gray-800">
      {slide.kind === 'promo' ? <PromoSlide key={slide.id} slide={slide} /> : <ProductSlide key={slide.id} slide={slide} />}

      {slides.length > 1 && (
        <>
          {/* Arrows (hidden on phones) */}
          <div className="pointer-events-none absolute inset-0 z-30 hidden sm:flex items-center justify-between px-3 sm:px-6 md:px-8">
            <button
              onClick={goToPrevious}
              className="pointer-events-auto rounded-full bg-white/10 p-2 opacity-100 backdrop-blur-sm transition-all hover:bg-white/20 md:opacity-0 md:group-hover:opacity-100"
              aria-label="Previous"
            >
              <ChevronLeft className="h-5 w-5 text-white sm:h-6 sm:w-6" />
            </button>
            <button
              onClick={goToNext}
              className="pointer-events-auto rounded-full bg-white/10 p-2 opacity-100 backdrop-blur-sm transition-all hover:bg-white/20 md:opacity-0 md:group-hover:opacity-100"
              aria-label="Next"
            >
              <ChevronRight className="h-5 w-5 text-white sm:h-6 sm:w-6" />
            </button>
          </div>

          {/* Dots */}
          <div className="absolute bottom-3 sm:bottom-5 md:bottom-8 left-1/2 z-30 -translate-x-1/2 flex gap-2">
            {slides.map((s, index) => (
              <button
                key={s.id}
                onClick={() => setCurrentIndex(index)}
                className={`h-1.5 w-1.5 rounded-full transition-all ${
                  index === activeIndex ? 'w-5 bg-amber-600' : 'bg-white/50 hover:bg-white/70'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
