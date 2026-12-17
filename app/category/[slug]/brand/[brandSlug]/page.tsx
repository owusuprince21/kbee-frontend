// app/category/[slug]/brand/[brandSlug]/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import ShopBrowser from '@/components/shop/ShopBrowser';
import { createPageMetadata } from '@/lib/seo';

type PageProps = {
  params: Promise<{ slug: string; brandSlug: string }>;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8000';

function titleize(value: string) {
  return value
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

async function fetchJson<T>(url: string, revalidate = 60): Promise<T> {
  const res = await fetch(url, { next: { revalidate } });
  if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
  return res.json();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const categorySlug = decodeURIComponent(resolvedParams.slug || '');
  const brandSlug = decodeURIComponent(resolvedParams.brandSlug || '');

  const categoryName = titleize(categorySlug);
  const brandName = titleize(brandSlug);

  if (!categorySlug || !brandSlug || categorySlug === 'undefined' || brandSlug === 'undefined') {
    return createPageMetadata({
      title: 'Shop by Brand',
      description: 'Browse KBee Computers products by category and brand.',
      path: '/shop',
    });
  }

  return createPageMetadata({
    title: `${brandName} ${categoryName}`,
    description: `Shop ${brandName} ${categoryName} at KBee Computers Ghana with quality products, support, and delivery.`,
    path: `/category/${categorySlug}/brand/${brandSlug}`,
  });
}

export default async function CategoryByBrandPage({ params }: PageProps) {
  const resolvedParams = await params;
  const categorySlug = decodeURIComponent(resolvedParams.slug || '');
  const brandSlug = decodeURIComponent(resolvedParams.brandSlug || '');

  if (!categorySlug || categorySlug === 'undefined' || categorySlug === 'null' || !brandSlug || brandSlug === 'undefined' || brandSlug === 'null') {
    notFound();
  }

  let category: any;
  try {
    category = await fetchJson<any>(`${API_BASE}/api/categories/${encodeURIComponent(categorySlug)}/`, 120);
    if (!category?.id) throw new Error('No category id');
  } catch {
    notFound();
  }

  const categoryName: string = category?.label || titleize(category?.name || categorySlug);
  const brandName = titleize(brandSlug);

  return (
    <Suspense fallback={<div className="container py-12"><div className="skeleton h-10 w-48" /></div>}>
      <ShopBrowser
        title={`${brandName} ${categoryName}`}
        fixedCategory={categorySlug}
        fixedBrand={brandSlug}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Shop', href: '/shop' },
          { label: categoryName, href: `/category/${categorySlug}` },
          { label: brandName },
        ]}
      />
    </Suspense>
  );
}
