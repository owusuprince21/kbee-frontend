'use client';

import { http } from './http';
import type { HeroSlide } from './types';
import type { Product } from '@/lib/types';

/** Active homepage slides managed in the admin ("Homepage banners"). */
export async function getHeroSlides(): Promise<HeroSlide[]> {
  const res = await http<HeroSlide[] | { results?: HeroSlide[] }>(`/api/hero/`);
  const list = Array.isArray(res) ? res : res?.results ?? [];
  return list.filter((s) => s && s.title && (s.image_url || s.kind === 'product'));
}

/** Fallback slide built from a product, used when no banners are set up. */
export function productToSlide(p: Product): HeroSlide {
  const anyP = p as any;
  return {
    id: `product-${p.id}`,
    kind: 'product',
    badge: (p.discount_percent ?? 0) > 0 ? `Get ${p.discount_percent}% off` : null,
    title: p.name,
    subtitle: p.description ?? '',
    image_url: anyP.main_image_url || anyP.main_image || p.images?.[0]?.image || null,
    cta_label: 'Shop Now',
    cta_href: p.slug ? `/product/${p.slug}` : '/shop',
    price: p.price,
    discount_price: p.discount_price ?? null,
  };
}
