'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';

import { useHydrated } from '@/hooks/useHydrated';
import { listProducts } from '@/lib/api/products';
import { productCover } from '@/lib/productView';
import type { Product } from '@/lib/types';

async function loadPromoProduct(): Promise<Product | null> {
  const featured: any = await listProducts({ is_featured: true, page_size: 1 });
  if (featured?.results?.length) return featured.results[0];
  const latest: any = await listProducts({ page_size: 1, ordering: '-created_at' });
  return latest?.results?.[0] ?? null;
}

export default function PromoBand() {
  const q = useQuery({ queryKey: ['home', 'promo-product'], queryFn: loadPromoProduct, staleTime: 60_000 });
  const hydrated = useHydrated();
  const product = hydrated ? q.data : undefined;

  return (
    <section className="relative overflow-hidden bg-gradient-to-r from-purple-500 to-pink-500">
      <div aria-hidden className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-white/10" />
      <div aria-hidden className="absolute -bottom-28 right-1/3 h-80 w-80 rounded-full bg-white/10" />
      <div className="container relative grid items-center gap-8 py-12 md:grid-cols-2 md:py-16">
        <div className="text-center text-white md:text-left">
          <h2 className="text-balance text-3xl font-extrabold leading-tight md:text-5xl">
            Discover the Latest Gadgets
            <br className="hidden md:block" /> with Exciting Deals!
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base text-white/90 md:mx-0 md:text-lg">Explore quality laptops and accessories at prices that make sense.</p>
          <Link href="/shop" className="mt-7 inline-flex items-center gap-3 rounded-full bg-[#ffffff] px-8 py-3.5 font-semibold text-purple-700 shadow-lg transition hover:scale-[1.03] active:scale-95">
            <ArrowRight className="h-5 w-5" />
            Shop now
          </Link>
        </div>
        <div className="relative mx-auto h-60 w-full max-w-sm md:h-72">
          {product ? (
            <Link href={`/product/${product.slug || product.id}`} className="absolute inset-0 block rotate-3 overflow-hidden rounded-3xl bg-white/90 shadow-2xl ring-4 ring-white/30 transition duration-500 hover:rotate-0 hover:scale-[1.03]" aria-label={product.name}>
              <Image src={productCover(product)} alt={product.name} fill sizes="(max-width:768px) 90vw, 384px" className="object-contain p-5" />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
