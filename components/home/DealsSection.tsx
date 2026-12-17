'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';

import { useHydrated } from '@/hooks/useHydrated';
import type { Product } from '@/lib/types';
import { listCategories } from '@/lib/api/categories';
import { listProducts } from '@/lib/api/products';
import { productCover, productPrice } from '@/lib/productView';

type Deal = { slug: string; name: string; products: Product[] };

async function loadDeals(): Promise<Deal[]> {
  const cats = await listCategories();
  const out: Deal[] = [];
  for (const c of cats.slice(0, 8)) {
    const res: any = await listProducts({ category: c.slug, page_size: 12 });
    const items: Product[] = res?.results ?? [];
    if (!items.length) continue;
    const ranked = [...items].sort((a, b) => productPrice(b).percent - productPrice(a).percent);
    out.push({ slug: c.slug, name: c.name, products: ranked.slice(0, 4) });
  }
  // Cards with a single product look sparse: prefer fuller categories, fall back if there are too few.
  const full = out.filter((d) => d.products.length >= 2);
  const chosen = full.length >= 2 ? full : out;
  return chosen.sort((a, b) => b.products.length - a.products.length).slice(0, 3);
}

function DealCard({ deal }: { deal: Deal }) {
  return (
    <div className="flex flex-col rounded-xl bg-card p-5 shadow-sm ring-1 ring-border transition hover:shadow-xl sm:p-6">
      <h3 className="text-balance text-center text-xl font-semibold leading-snug">
        Best deals for you on <span className="text-brand-ink">{deal.name}</span>
      </h3>
      <div className="mt-6 grid flex-1 grid-cols-2 gap-x-3 gap-y-5">
        {deal.products.map((p) => {
          const { percent, hasDiscount } = productPrice(p);
          return (
            <Link key={p.id} href={`/product/${p.slug || p.id}`} className="group flex flex-col items-center text-center">
              <span className="img-panel relative block aspect-square w-full overflow-hidden rounded-lg">
                <Image src={productCover(p)} alt={p.name} fill sizes="(max-width:640px) 40vw, 160px" className="object-contain p-2 transition duration-500 group-hover:scale-110" />
              </span>
              {hasDiscount ? (
                <span className="mb-1.5 mt-2 rounded bg-brand px-2 py-0.5 text-xs font-bold text-brand-foreground shadow">{percent}% off</span>
              ) : (
                <span className="mb-1.5 mt-2 h-5" />
              )}
              <span className="line-clamp-1 w-full text-sm font-medium group-hover:text-brand-ink">{p.name}</span>
            </Link>
          );
        })}
      </div>
      <Link
        href={`/category/${deal.slug}`}
        className="group mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-border bg-background text-sm font-semibold transition hover:bg-foreground hover:text-background"
      >
        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
        Collections
      </Link>
    </div>
  );
}

export default function DealsSection() {
  const q = useQuery({ queryKey: ['home', 'deals'], queryFn: loadDeals, staleTime: 60_000 });
  const hydrated = useHydrated();
  const data = hydrated ? q.data : undefined;
  const isLoading = !hydrated || q.isLoading;
  if (!isLoading && !data?.length) return null;

  return (
    <section className="bg-section py-14 md:py-16">
      <div className="container">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="rounded-xl bg-card p-6 ring-1 ring-border">
                  <div className="skeleton mx-auto h-6 w-2/3" />
                  <div className="mt-6 grid grid-cols-2 gap-4">
                    {Array.from({ length: 4 }).map((__, j) => (
                      <div key={j} className="skeleton aspect-square" />
                    ))}
                  </div>
                  <div className="skeleton mt-6 h-11" />
                </div>
              ))
            : data!.map((d) => <DealCard key={d.slug} deal={d} />)}
        </div>
      </div>
    </section>
  );
}
