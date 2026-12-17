'use client';

import { useQuery } from '@tanstack/react-query';

import HeroSlider from '@/components/home/HeroSlider';
import CategoryTiles from '@/components/home/CategoryTiles';
import DealsSection from '@/components/home/DealsSection';
import FeaturedTabs from '@/components/home/FeaturedTabs';
import Advantages from '@/components/home/Advantages';
import PromoBand from '@/components/home/PromoBand';
import Testimonials from '@/components/home/Testimonials';
import WhatsAppCta from '@/components/home/WhatsAppCta';
import CountdownBanner from '@/components/CountdownBanner';
import HotDeal from '@/components/HotDeal';
import RecentlyViewedRail from '@/components/rails/RecentlyViewedRail';

import { useHydrated } from '@/hooks/useHydrated';
import { getHeroSlides, productToSlide } from '@/lib/api/hero';
import { listProducts } from '@/lib/api/products';
import { listHotItems, type HotItemAPI } from '@/lib/api/hotItems';
import type { HeroSlide } from '@/lib/api/types';
import type { Product } from '@/lib/types';

const safeUrl = (u?: string | null) => (u ? (u.startsWith('http://') ? u.replace(/^http:\/\//, 'https://') : u) : undefined);
const toNum = (v: unknown): number | undefined => {
  if (v == null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** Banners from the admin ("Homepage banners"); falls back to featured/latest products. */
async function loadHeroSlides(): Promise<HeroSlide[]> {
  const slides = await getHeroSlides().catch(() => [] as HeroSlide[]);
  if (slides.length) return slides;
  const featured: any = await listProducts({ is_featured: true, page_size: 5 });
  let items: Product[] = featured?.results ?? [];
  if (!items.length) {
    const latest: any = await listProducts({ page_size: 5, ordering: '-created_at' });
    items = latest?.results ?? [];
  }
  return items.map(productToSlide);
}

function HotItems() {
  const { data } = useQuery({
    queryKey: ['home', 'hot-items'],
    queryFn: async () => {
      const res = await listHotItems('active');
      return Array.isArray(res) ? res.filter((h: HotItemAPI) => h.is_running !== false) : [];
    },
    staleTime: 60_000,
  });
  const hydrated = useHydrated();
  if (!hydrated || !data?.length) return null;
  return (
    <>
      {data.map((h) => (
        <HotDeal
          key={h.id}
          title={h.title || h.category_name || 'Hot Deal'}
          productTitle={h.product_title || h.product_name || 'Featured Product'}
          specs={(h.specs && h.specs.trim()) || (h.product_description ? String(h.product_description).slice(0, 120) + '…' : '')}
          price={toNum(h.price) ?? 0}
          compareAt={toNum(h.compare_at_price)}
          image={safeUrl(h.image_url) || safeUrl(h.main_image_url) || '/placeholder.png'}
          href={h.cta_href || (h.product_slug ? `/product/${h.product_slug}` : '/shop')}
          ctaText={h.cta_text || 'Shop Now'}
        />
      ))}
    </>
  );
}

export default function Home() {
  const hero = useQuery({ queryKey: ['home', 'hero'], queryFn: loadHeroSlides, staleTime: 30_000 });
  const hydrated = useHydrated();

  return (
    <main>
      <HeroSlider slides={hydrated ? hero.data ?? [] : []} loading={!hydrated || hero.isLoading} />
      <DealsSection />
      <FeaturedTabs />
      <CountdownBanner />
      <CategoryTiles />
      <HotItems />
      <Advantages />
      <PromoBand />
      <Testimonials />
      <div className="container py-4">
        <RecentlyViewedRail />
      </div>
      <WhatsAppCta />
    </main>
  );
}
