// app/category/[slug]/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import ShopBrowser from '@/components/shop/ShopBrowser';
import { breadcrumbJsonLd, createPageMetadata, jsonLdString } from '@/lib/seo';

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{
    page?: string;
    page_size?: string;
    ordering?: string;
    q?: string;
    brand?: string;
  }>;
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

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams.slug || '');

  if (!slug || slug === 'undefined' || slug === 'null') {
    return createPageMetadata({
      title: 'Category',
      description: 'Browse KBee Computers product categories in Ghana.',
      path: '/shop',
    });
  }

  try {
    const res = await fetch(`${API_BASE}/api/categories/${encodeURIComponent(slug)}/`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) throw new Error('Category not found');
    const category = await res.json();
    const name = category?.label || titleize(category?.name || slug);
    return createPageMetadata({
      title: name,
      description:
        category?.description ||
        `Shop ${name} at KBee Computers Ghana. Find quality new and UK used products with reliable support and delivery.`,
      path: `/category/${slug}`,
      image: category?.image || category?.image_url || undefined,
    });
  } catch {
    const name = titleize(slug);
    return createPageMetadata({
      title: name,
      description: `Shop ${name} at KBee Computers Ghana.`,
      path: `/category/${slug}`,
    });
  }
}

export default async function CategoryPage({ params }: PageProps) {
  const resolvedParams = await params;
  const slug = decodeURIComponent(resolvedParams.slug || '');

  if (!slug || slug === 'undefined' || slug === 'null') {
    notFound();
  }

  // Unknown category -> 404 page
  const catRes = await fetch(`${API_BASE}/api/categories/${encodeURIComponent(slug)}/`, { next: { revalidate: 60 } });
  if (!catRes.ok) notFound();
  const category = await catRes.json();
  const name: string = category?.label || titleize(category?.name || slug);

  return (
    <Suspense fallback={<div className="container py-12"><div className="skeleton h-10 w-48" /></div>}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdString(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Shop', path: '/shop' },
              { name, path: `/category/${slug}` },
            ])
          ),
        }}
      />
      <ShopBrowser
        title={name}
        subtitle={category?.description || undefined}
        fixedCategory={slug}
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Shop', href: '/shop' }, { label: name }]}
      />
    </Suspense>
  );
}
