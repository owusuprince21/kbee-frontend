'use client';

import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import ProductCard, { ProductCardSkeleton } from '@/components/ProductCard';
import { useHydrated } from '@/hooks/useHydrated';
import SectionHeading from '@/components/SectionHeading';
import { listProducts } from '@/lib/api/products';
import type { Product } from '@/lib/types';

const TABS = [
  { id: 'top', label: 'Top rated' },
  { id: 'popular', label: 'Most popular' },
  { id: 'new', label: 'New items' },
] as const;
type TabId = (typeof TABS)[number]['id'];

async function load(tab: TabId): Promise<Product[]> {
  const base = { page_size: 8 } as const;
  const pick = async (q: Record<string, unknown>) => ((await listProducts({ ...base, ...q })) as any)?.results as Product[] | undefined;
  let items: Product[] | undefined;
  if (tab === 'top') items = await pick({ min_rating: 1, ordering: '-avg_rating' });
  if (tab === 'popular') items = await pick({ is_best_seller: true });
  if (tab === 'new') items = await pick({ is_new_arrival: true, ordering: '-created_at' });
  if (items?.length) return items;
  // Not enough tagged products yet: fall back to the newest ones so the section is never empty.
  return (await pick({ ordering: '-created_at' })) ?? [];
}

export default function FeaturedTabs() {
  const [tab, setTab] = useState<TabId>('top');
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['home', 'featured', tab], queryFn: () => load(tab), staleTime: 60_000 });
  const hydrated = useHydrated();
  const data = hydrated ? q.data : undefined;
  const isLoading = !hydrated || q.isLoading;
  const isFetching = q.isFetching;

  // Warm the other tabs so switching feels instant
  useEffect(() => {
    TABS.filter((t) => t.id !== tab).forEach((t) =>
      qc.prefetchQuery({ queryKey: ['home', 'featured', t.id], queryFn: () => load(t.id), staleTime: 60_000 })
    );
  }, [tab, qc]);

  return (
    <section className="container py-14 md:py-16">
      <SectionHeading title="Featured Products" href="/shop" linkLabel="Shop all products">
        <div role="tablist" aria-label="Featured product lists" className="flex gap-1 rounded-full bg-muted p-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                tab === t.id ? 'bg-background text-foreground shadow' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </SectionHeading>

      <div className={`grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5 ${isFetching && !isLoading ? 'opacity-60' : 'opacity-100'}`}>
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => <ProductCardSkeleton key={i} />)
          : (data ?? []).map((p) => <ProductCard key={p.id} product={p} />)}
      </div>
      {!isLoading && !data?.length ? <p className="py-12 text-center text-muted-foreground">Products will appear here soon.</p> : null}
    </section>
  );
}
