// app/search/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import ShopBrowser from '@/components/shop/ShopBrowser';
import { createPageMetadata, privatePageRobots } from '@/lib/seo';

type PageProps = {
  searchParams: Promise<{ q?: string }>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const q = (resolvedSearchParams.q || '').trim();

  return createPageMetadata({
    title: q ? `Search results for ${q}` : 'Search Products',
    description: q
      ? `Shop KBee Computers products matching ${q}, including quality laptops, accessories, storage, and computer essentials in Ghana.`
      : 'Search quality new and UK used laptops, accessories, storage, peripherals, and computer essentials from KBee Computers in Ghana.',
    path: q ? `/search?q=${encodeURIComponent(q)}` : '/search',
    // result pages are thin, near-duplicate listings: crawl them for links, keep them out of the index
    robots: privatePageRobots,
  });
}

export default async function SearchPage({ searchParams }: PageProps) {
  const q = ((await searchParams).q || '').trim();
  return (
    <Suspense fallback={<div className="container py-12"><div className="skeleton h-10 w-48" /></div>}>
      <ShopBrowser
        title={q ? `Results for “${q}”` : 'All products'}
        subtitle={q ? 'Products matching your search.' : undefined}
        search={q || undefined}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Search' }]}
      />
    </Suspense>
  );
}
