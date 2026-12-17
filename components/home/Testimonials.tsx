'use client';

import { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Quote } from 'lucide-react';

import Stars from '@/components/Stars';
import { useHydrated } from '@/hooks/useHydrated';
import { http } from '@/lib/api/http';

type Review = {
  id: number;
  comment: string;
  rating: number | string;
  customer?: { full_name?: string | null; photo_url?: string | null } | null;
  customer_name?: string | null;
  product_name?: string | null;
  product_slug?: string | null;
};

async function loadReviews(): Promise<Review[]> {
  try {
    const res: any = await http('/api/reviews/?page_size=12&ordering=-created_at');
    const list: Review[] = Array.isArray(res) ? res : res?.results ?? [];
    const seen = new Set<string>();
    return list.filter((r) => {
      const key = String(r.id ?? r.comment);
      if (!r.comment?.trim() || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch {
    return [];
  }
}

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'K';

export default function Testimonials() {
  const q = useQuery({ queryKey: ['home', 'reviews'], queryFn: loadReviews, staleTime: 60_000 });
  const hydrated = useHydrated();
  const data = hydrated ? q.data : undefined;
  const rail = useRef<HTMLDivElement>(null);
  // Only real customer reviews are shown. No reviews yet: the section stays hidden.
  if (!data?.length) return null;

  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * (rail.current.clientWidth * 0.8), behavior: 'smooth' });

  return (
    <section className="bg-section-alt py-14 md:py-16">
      <div className="container">
        <div className="mb-8 flex items-end justify-between gap-4 md:mb-10">
          <h2 className="section-title">What Our Customers Say</h2>
          <div className="hidden gap-2 sm:flex">
            <button onClick={() => scroll(-1)} aria-label="Previous reviews" className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card transition hover:bg-muted">
              <ArrowLeft className="h-4 w-4" />
            </button>
            <button onClick={() => scroll(1)} aria-label="Next reviews" className="grid h-10 w-10 place-items-center rounded-full border border-border bg-card transition hover:bg-muted">
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div ref={rail} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:gap-6 md:px-0">
          {data.map((r) => {
            const name = r.customer?.full_name || r.customer_name || 'Verified customer';
            const photo = r.customer?.photo_url;
            return (
              <figure key={r.id} className="flex w-[85%] shrink-0 snap-start flex-col rounded-xl border border-border bg-card p-6 shadow-sm sm:w-[calc(50%-0.75rem)] lg:w-[calc(33.333%-1rem)]">
                <Quote className="h-7 w-7 text-brand-ink/60" />
                <Stars rating={Number(r.rating)} size={16} className="mt-3" />
                <blockquote className="mt-3 line-clamp-5 flex-1 text-sm leading-6 text-foreground/85">{r.comment}</blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                  <span className="relative grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-sm font-bold">
                    {photo ? <Image src={photo} alt="" fill sizes="44px" className="object-cover" /> : initials(name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{name}</span>
                    {r.product_name ? (
                      r.product_slug ? (
                        <Link href={`/product/${r.product_slug}`} className="block truncate text-xs text-muted-foreground hover:text-brand-ink">
                          on {r.product_name}
                        </Link>
                      ) : (
                        <span className="block truncate text-xs text-muted-foreground">on {r.product_name}</span>
                      )
                    ) : null}
                  </span>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
